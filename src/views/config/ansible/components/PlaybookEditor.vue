<template>
	<el-drawer v-model="state.visible" :title="drawerTitle" size="90%" :close-on-click-modal="false">
		<div v-loading="state.loading" class="playbook-editor">
			<el-form v-if="state.mode === 'create'" :model="state" label-width="90px" class="meta-form">
				<el-row :gutter="16">
					<el-col :span="10">
						<el-form-item label="Playbook 名称" required>
							<el-input v-model="state.name" placeholder="请输入 Playbook 名称" maxlength="64" />
						</el-form-item>
					</el-col>
					<el-col :span="10">
						<el-form-item label="描述">
							<el-input v-model="state.description" placeholder="用途说明（可选）" maxlength="500" />
						</el-form-item>
					</el-col>
					<el-col :span="4">
						<el-form-item label="启用">
							<el-switch v-model="state.enabled" active-value="1" inactive-value="0" inline-prompt active-text="启" inactive-text="禁" />
						</el-form-item>
					</el-col>
				</el-row>
			</el-form>
			<div v-else class="editor-head">
				<span class="head-name">{{ state.playbookName }}</span>
				<span class="head-meta">
					当前编辑版本：{{ state.versionNo ? `v${state.versionNo}` : '尚无版本' }}
					<span v-if="state.publishedVersionNo"> · 当前发布版本 v{{ state.publishedVersionNo }}</span>
				</span>
			</div>

			<div class="remark-row">
				<el-input
					v-model="state.remark"
					maxlength="500"
					show-word-limit
					:placeholder="state.mode === 'create' ? '初始版本变更说明（必填）' : '新版本变更说明（保存为新版本时必填）'"
				/>
			</div>

			<div class="editor-body">
				<div class="editor-left">
					<div class="editor-tip">
						Playbook 需为 YAML plays 列表，每个 play 必须包含非空 hosts 字段；目标机无需安装 Ansible（仅需 SSH）。目标机缺少 Python 3 时建议使用 gather_facts: false 与 raw 模块。Playbook 可在目标机执行任意命令，等同高权限运维操作。
					</div>
					<div class="codemirror-box">
						<codemirror v-model="state.content" :extensions="extensions" placeholder="在此编写 YAML Playbook" />
					</div>
				</div>
				<div class="editor-right">
					<div class="section-title">默认变量（JSON 对象，可选）</div>
					<el-alert
						type="info"
						:closable="false"
						show-icon
						class="mb10"
						title="默认变量会保存到版本中，请勿填写密码、密钥等敏感值；优先级：默认变量 < 变量集 < 执行时额外变量。"
					/>
					<el-input
						v-model="state.defaultVars"
						type="textarea"
						:rows="10"
						placeholder='{"key": "value"}'
						class="json-input"
					/>
					<div class="muted mt8">执行预览时变量值会按来源展示，敏感变量统一掩码为 ******。</div>
				</div>
			</div>
		</div>

		<template #footer>
			<div class="editor-footer">
				<span class="footer-tip">保存后生成不可变版本，需发布后才能执行</span>
				<div class="footer-actions">
					<el-button @click="state.visible = false">关闭</el-button>
					<el-button v-if="state.mode === 'edit'" v-auths="['config:ansible:version-list']" @click="onOpenVersions">版本历史</el-button>
					<el-button
						v-if="state.mode === 'create'"
						type="primary"
						:loading="state.saving"
						:disabled="state.saving"
						v-auths="['config:ansible:add']"
						@click="onSaveVersion"
					>
						保存为新版本
					</el-button>
					<el-button
						v-else
						type="primary"
						:loading="state.saving"
						:disabled="state.saving"
						v-auths="['config:ansible:version-save']"
						@click="onSaveVersion"
					>
						保存为新版本
					</el-button>
				</div>
			</div>
		</template>

		<!-- 版本历史 -->
		<el-dialog v-model="state.versionVisible" title="版本历史" width="900px" append-to-body :close-on-click-modal="false">
			<div class="version-toolbar">
				<span class="muted">对比版本：</span>
				<el-select v-model="state.diffFromId" size="small" placeholder="旧版本" style="width: 130px">
					<el-option v-for="item in state.versions" :key="item.id" :label="`v${item.versionNo}`" :value="item.id" />
				</el-select>
				<span class="muted">→</span>
				<el-select v-model="state.diffToId" size="small" placeholder="新版本" style="width: 130px">
					<el-option v-for="item in state.versions" :key="item.id" :label="`v${item.versionNo}`" :value="item.id" />
				</el-select>
				<el-button size="small" plain type="primary" class="ml10" v-auths="['config:ansible:diff']" :disabled="!state.diffFromId || !state.diffToId || state.diffFromId === state.diffToId" @click="onOpenDiff">
					对比
				</el-button>
				<el-button size="small" plain class="ml10" @click="loadVersions">刷新</el-button>
			</div>
			<el-table :data="state.versions" v-loading="state.versionLoading" size="small" border style="width: 100%">
				<template #empty><div class="muted">暂无版本记录</div></template>
				<el-table-column label="版本" width="130">
					<template #default="scope">
						<span class="mono-text">v{{ scope.row.versionNo }}</span>
						<el-tag v-if="isPublished(scope.row)" type="success" size="small" class="ml5">当前发布</el-tag>
					</template>
				</el-table-column>
				<el-table-column prop="remark" label="变更说明" min-width="180" show-overflow-tooltip />
				<el-table-column prop="createdBy" label="创建人" width="100" show-overflow-tooltip />
				<el-table-column label="创建时间" width="150">
					<template #default="scope">{{ formatShortTime(scope.row.createdAt) }}</template>
				</el-table-column>
				<el-table-column label="操作" width="250">
					<template #default="scope">
						<el-button size="small" text type="primary" v-auths="['config:ansible:version-detail']" @click="onViewVersion(scope.row)">查看</el-button>
						<el-button size="small" text type="primary" v-auths="['config:ansible:publish']" @click="onPublishVersion(scope.row)">
							{{ isRollbackTarget(scope.row) ? '回滚到此版本' : '发布此版本' }}
						</el-button>
					</template>
				</el-table-column>
			</el-table>
			<template #footer>
				<el-button @click="state.versionVisible = false">关闭</el-button>
			</template>
		</el-dialog>

		<!-- 版本详情 -->
		<el-dialog v-model="state.viewVisible" :title="`版本详情 v${state.viewVersion?.versionNo || ''}`" width="820px" append-to-body>
			<div v-loading="state.viewLoading">
				<div v-if="state.viewVersion">
					<div class="muted mb10">
						变更说明：{{ state.viewVersion.remark || '—' }} · {{ state.viewVersion.createdBy || '—' }} · {{ formatTime(state.viewVersion.createdAt) }}
					</div>
					<div class="section-title">Playbook 内容</div>
					<pre class="code-pre">{{ state.viewVersion.content || '（空）' }}</pre>
					<div class="section-title">默认变量</div>
					<pre class="code-pre">{{ normalizeDefaultVars(state.viewVersion.defaultVars) }}</pre>
				</div>
			</div>
			<template #footer>
				<el-button @click="state.viewVisible = false">关闭</el-button>
			</template>
		</el-dialog>

		<!-- 版本对比 -->
		<el-dialog v-model="state.diffVisible" title="版本对比" width="920px" append-to-body>
			<div v-loading="state.diffLoading">
				<DiffView v-if="state.diff" :diff="state.diff" variable-mode="playbook" />
			</div>
			<template #footer>
				<el-button @click="state.diffVisible = false">关闭</el-button>
			</template>
		</el-dialog>
	</el-drawer>
</template>

<script setup lang="ts" name="configAnsiblePlaybookEditor">
import { computed, reactive } from 'vue';
import { ElMessage } from 'element-plus';
import { Codemirror } from 'vue-codemirror';
import { yaml } from '@codemirror/legacy-modes/mode/yaml';
import { StreamLanguage } from '@codemirror/language';
import { useConfigApi } from '/@/api/config';
import type { ConfigVersionDiffType, ConfigVersionItemType, RowAnsiblePlaybookType } from '/@/types/views';
import {
	confirmConfigAction,
	formatShortTime,
	formatTime,
	getConfigErrorStatus,
	handleConfigActionError,
	isJsonObjectText,
	isTruthyFlag,
} from '/@/views/config/components/dict';
import DiffView from '/@/views/config/components/DiffView.vue';

const emit = defineEmits(['refresh']);
const configApi = useConfigApi();

const extensions = [StreamLanguage.define(yaml as any)];

const normalizeDefaultVars = (input: any): string => {
	if (input === undefined || input === null || input === '') return '{}';
	if (typeof input === 'string') {
		try {
			return JSON.stringify(JSON.parse(input), null, 2);
		} catch (error) {
			return input;
		}
	}
	try {
		return JSON.stringify(input, null, 2);
	} catch (error) {
		return '{}';
	}
};

const state = reactive({
	visible: false,
	mode: 'create' as 'create' | 'edit',
	loading: false,
	saving: false,
	playbookId: 0,
	playbookName: '',
	versionId: 0,
	versionNo: 0,
	publishedVersionId: 0,
	publishedVersionNo: 0,
	content: '',
	defaultVars: '{}',
	remark: '',
	name: '',
	description: '',
	enabled: '1',
	versionVisible: false,
	versionLoading: false,
	versions: [] as ConfigVersionItemType[],
	diffFromId: undefined as number | undefined,
	diffToId: undefined as number | undefined,
	diffVisible: false,
	diffLoading: false,
	diff: null as ConfigVersionDiffType | null,
	viewVisible: false,
	viewLoading: false,
	viewVersion: null as any,
});

const drawerTitle = computed(() => (state.mode === 'create' ? '新建 Playbook' : `Playbook 编辑：${state.playbookName}`));

const resetState = () => {
	state.loading = false;
	state.saving = false;
	state.playbookId = 0;
	state.playbookName = '';
	state.versionId = 0;
	state.versionNo = 0;
	state.publishedVersionId = 0;
	state.publishedVersionNo = 0;
	state.content = '';
	state.defaultVars = '{}';
	state.remark = '';
	state.name = '';
	state.description = '';
	state.enabled = '1';
	state.versions = [];
	state.diffFromId = undefined;
	state.diffToId = undefined;
	state.versionVisible = false;
	state.diffVisible = false;
	state.diff = null;
	state.viewVisible = false;
	state.viewVersion = null;
};

const applyVersion = (version: any) => {
	state.versionId = version?.id || 0;
	state.versionNo = version?.versionNo || 0;
	state.content = version?.content || '';
	state.defaultVars = normalizeDefaultVars(version?.defaultVars);
	state.remark = '';
};

const loadDetail = async () => {
	if (!state.playbookId) return;
	state.loading = true;
	try {
		const res = await configApi.getAnsibleDetail({ id: state.playbookId });
		if (res && res.code === 200 && res.data) {
			const data = res.data;
			state.playbookName = data.playbook?.name || state.playbookName;
			state.publishedVersionId = data.publishedVersionId || data.playbook?.publishedVersionId || 0;
			state.publishedVersionNo = data.playbook?.publishedVersionNo || 0;
			applyVersion(data.version);
		}
	} catch (error) {
		handleConfigActionError(error, () => {
			state.visible = false;
			emit('refresh');
		});
	} finally {
		state.loading = false;
	}
};

const open = async (playbook?: RowAnsiblePlaybookType | null) => {
	resetState();
	state.visible = true;
	if (!playbook) {
		state.mode = 'create';
		return;
	}
	state.mode = 'edit';
	state.playbookId = playbook.id;
	state.playbookName = playbook.name;
	state.publishedVersionId = playbook.publishedVersionId || 0;
	state.publishedVersionNo = playbook.publishedVersionNo || 0;
	await loadDetail();
};

const onSaveVersion = async () => {
	if (state.saving) return;
	if (state.mode === 'create' && !state.name.trim()) {
		ElMessage.warning('请输入 Playbook 名称');
		return;
	}
	if (!state.remark.trim()) {
		ElMessage.warning(state.mode === 'create' ? '请填写初始版本变更说明' : '请填写新版本变更说明');
		return;
	}
	if (!isJsonObjectText(state.defaultVars)) {
		ElMessage.warning('默认变量必须是合法的 JSON 对象');
		return;
	}
	state.saving = true;
	try {
		const defaultVars = state.defaultVars.trim() || '{}';
		if (state.mode === 'create') {
			const res = await configApi.addAnsible({
				name: state.name.trim(),
				description: state.description,
				enabled: state.enabled,
				content: state.content,
				defaultVars,
				remark: state.remark.trim(),
			});
			if (res && res.code === 200) {
				ElMessage.success(`已创建 Playbook 并保存 v${res.data?.versionNo || 1}`);
				state.visible = false;
				emit('refresh');
			} else if (res && res.msg) {
				ElMessage.error(res.msg);
			}
			return;
		}
		const res = await configApi.saveAnsibleVersion({
			playbookId: state.playbookId,
			content: state.content,
			defaultVars,
			remark: state.remark.trim(),
		});
		if (res && res.code === 200) {
			ElMessage.success(`已保存 v${res.data?.versionNo || ''}`);
			state.versionId = res.data?.versionId || state.versionId;
			state.versionNo = res.data?.versionNo || state.versionNo + 1;
			state.remark = '';
			emit('refresh');
		} else if (res && res.msg) {
			ElMessage.error(res.msg);
		}
	} catch (error) {
		const status = getConfigErrorStatus(error);
		if (status === 403 || status === 409) {
			handleConfigActionError(error, () => emit('refresh'));
		}
	} finally {
		state.saving = false;
	}
};

const isPublished = (version: ConfigVersionItemType) => {
	return isTruthyFlag(version.published) || version.id === state.publishedVersionId;
};

const isRollbackTarget = (version: ConfigVersionItemType) => {
	return state.publishedVersionNo > 0 && version.versionNo < state.publishedVersionNo;
};

const loadVersions = async () => {
	if (!state.playbookId) return;
	state.versionLoading = true;
	try {
		const res = await configApi.getAnsibleVersionList({ playbookId: state.playbookId });
		if (res && res.code === 200) {
			state.versions = res.data || [];
			if (state.versions.length >= 2) {
				if (!state.diffToId) state.diffToId = state.versions[0].id;
				if (!state.diffFromId) state.diffFromId = state.versions[1].id;
			}
			const published = state.versions.find((item) => isPublished(item));
			if (published) {
				state.publishedVersionId = published.id;
				state.publishedVersionNo = published.versionNo;
			}
		}
	} catch (error) {
		// 拦截器已提示
	} finally {
		state.versionLoading = false;
	}
};

const onOpenVersions = () => {
	state.versionVisible = true;
	loadVersions();
};

const onViewVersion = async (version: ConfigVersionItemType) => {
	state.viewVisible = true;
	state.viewVersion = null;
	state.viewLoading = true;
	try {
		const res = await configApi.getAnsibleVersionDetail({ playbookId: state.playbookId, versionId: version.id });
		if (res && res.code === 200) state.viewVersion = res.data;
	} catch (error) {
		// 拦截器已提示
	} finally {
		state.viewLoading = false;
	}
};

const onOpenDiff = async () => {
	if (!state.diffFromId || !state.diffToId) return;
	state.diffVisible = true;
	state.diffLoading = true;
	state.diff = null;
	try {
		const res = await configApi.getAnsibleVersionDiff({
			playbookId: state.playbookId,
			fromVersionId: state.diffFromId,
			toVersionId: state.diffToId,
		});
		if (res && res.code === 200) state.diff = res.data || null;
	} catch (error) {
		handleConfigActionError(error, () => (state.diffVisible = false));
	} finally {
		state.diffLoading = false;
	}
};

const onPublishVersion = async (version: ConfigVersionItemType) => {
	const rollback = isRollbackTarget(version);
	const message = rollback
		? `确认将 v${version.versionNo} 设为当前发布版本？该操作属于回滚（当前发布版本 v${state.publishedVersionNo} → v${version.versionNo}），已创建的执行记录不受影响。`
		: `确认将 v${version.versionNo} 设为当前发布版本？执行 Playbook 默认使用该版本。`;
	if (!(await confirmConfigAction(message, rollback ? '回滚版本' : '发布版本'))) return;
	try {
		const res = await configApi.publishAnsibleVersion({ playbookId: state.playbookId, versionId: version.id });
		if (res && res.code === 200) {
			const action = res.data?.action || (rollback ? 'rollback' : 'publish');
			ElMessage.success(action === 'rollback' ? `已回滚到 v${version.versionNo}` : `已发布 v${version.versionNo}`);
			state.publishedVersionId = version.id;
			state.publishedVersionNo = version.versionNo;
			await loadVersions();
			emit('refresh');
		} else if (res && res.msg) {
			ElMessage.error(res.msg);
		}
	} catch (error) {
		handleConfigActionError(error, () => loadVersions());
	}
};

defineExpose({ open });
</script>

<style scoped lang="scss">
.playbook-editor {
	min-height: 420px;
}

.meta-form :deep(.el-form-item) {
	margin-bottom: 8px;
}

.editor-head {
	display: flex;
	align-items: baseline;
	gap: 12px;
	margin-bottom: 10px;
}

.head-name {
	font-size: 16px;
	font-weight: 600;
	color: var(--el-text-color-primary);
}

.head-meta {
	font-size: 12px;
	color: var(--el-text-color-secondary);
}

.remark-row {
	margin-bottom: 10px;
}

.editor-body {
	display: grid;
	grid-template-columns: minmax(0, 1.2fr) minmax(0, 0.8fr);
	gap: 16px;
	align-items: start;
}

@media (max-width: 1100px) {
	.editor-body {
		grid-template-columns: 1fr;
	}
}

.editor-tip {
	font-size: 12px;
	line-height: 1.7;
	color: var(--el-text-color-secondary);
	background: var(--el-fill-color-light);
	border-radius: 6px;
	padding: 8px 10px;
	margin-bottom: 8px;
}

.codemirror-box {
	border: 1px solid var(--og-hairline, var(--el-border-color-lighter));
	border-radius: 8px;
	overflow: hidden;
}

.codemirror-box :deep(.cm-editor) {
	height: 480px;
	font-size: 13px;
}

.codemirror-box :deep(.cm-scroller) {
	font-family: var(--og-font-mono, Consolas, monospace);
}

.section-title {
	font-size: 13px;
	font-weight: 600;
	color: var(--el-text-color-primary);
	margin: 12px 0 8px;
}

.json-input :deep(textarea) {
	font-family: var(--og-font-mono, Consolas, monospace);
	font-size: 12px;
}

.muted {
	font-size: 12px;
	line-height: 1.6;
	color: var(--el-text-color-secondary);
}

.mt8 {
	margin-top: 8px;
}

.mb10 {
	margin-bottom: 10px;
}

.mono-text {
	font-family: var(--og-font-mono, Consolas, monospace);
	font-size: 12px;
}

.editor-footer {
	display: flex;
	align-items: center;
	justify-content: space-between;
	gap: 16px;
}

.footer-tip {
	font-size: 12px;
	color: var(--el-text-color-secondary);
}

.footer-actions {
	display: flex;
	gap: 8px;
}

.code-pre {
	margin: 0 0 10px;
	padding: 10px 12px;
	font-family: var(--og-font-mono, Consolas, monospace);
	font-size: 12px;
	line-height: 1.7;
	white-space: pre;
	overflow: auto;
	max-height: 320px;
	background: var(--el-fill-color-lighter);
	border-radius: 6px;
}

.version-toolbar {
	display: flex;
	align-items: center;
	gap: 8px;
	margin-bottom: 10px;
}
</style>
