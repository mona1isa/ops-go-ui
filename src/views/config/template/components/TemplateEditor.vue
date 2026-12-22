<template>
	<el-drawer v-model="state.visible" :title="drawerTitle" size="90%" :close-on-click-modal="false">
		<div v-loading="state.loading" class="template-editor">
			<!-- 新建模板：基础信息 -->
			<el-form v-if="state.mode === 'create'" :model="state" label-width="80px" class="meta-form">
				<el-row :gutter="16">
						<el-col :span="9">
						<el-form-item label="模板名称" required>
							<el-input v-model="state.name" placeholder="请输入模板名称" maxlength="64" />
						</el-form-item>
					</el-col>
						<el-col :span="6">
						<el-form-item label="分类">
							<el-select v-model="state.category" filterable allow-create class="w100" placeholder="分类">
								<el-option v-for="item in CONFIG_TEMPLATE_CATEGORIES" :key="item" :label="item" :value="item" />
							</el-select>
						</el-form-item>
					</el-col>
						<el-col :span="3">
						<el-form-item label="启用">
							<el-switch v-model="state.enabled" active-value="1" inactive-value="0" inline-prompt active-text="启" inactive-text="禁" />
						</el-form-item>
					</el-col>
						<el-col :span="6">
						<el-form-item label="描述">
							<el-input v-model="state.description" placeholder="可选" maxlength="500" />
						</el-form-item>
					</el-col>
				</el-row>
			</el-form>
			<div v-else class="editor-head">
				<span class="head-name">{{ state.templateName }}</span>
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
					<div class="editor-tip" v-pre>
						支持变量占位 {{ name }}、内建 {{ host.ip }}、过滤器 upper/lower/trim/quote/json/default("...")、空白裁剪 {{- name -}} 与转义 \{{；不支持 {% if %} / {% for %} 控制语句，复杂模板请使用 Ansible Playbook。
					</div>
					<div class="codemirror-box">
						<codemirror v-model="state.content" :extensions="extensions" placeholder="在此编写配置模板内容" />
					</div>
				</div>
				<div class="editor-right">
					<div class="vars-head">
						<div class="section-title">变量定义</div>
						<div class="vars-actions">
							<el-button size="small" plain type="primary" :disabled="undeclaredVars.length === 0" @click="onSyncVariables">同步为变量定义</el-button>
							<el-button size="small" plain @click="onAddVar">添加变量</el-button>
						</div>
					</div>
					<el-alert
						v-if="undeclaredVars.length > 0"
						type="warning"
						:closable="false"
						show-icon
						class="mb10"
						:title="`模板中以下变量尚未声明：${undeclaredVars.join('、')}`"
					/>
					<div class="vars-table-wrap">
						<el-table :data="variables" size="small" border style="width: 100%">
							<template #empty>
								<div class="muted">暂无变量定义，可使用「同步为变量定义」从模板中提取</div>
							</template>
							<el-table-column label="变量名" min-width="130">
								<template #default="scope">
									<el-input v-model="scope.row.name" size="small" placeholder="变量名" />
								</template>
							</el-table-column>
							<el-table-column label="类型" width="100">
								<template #default="scope">
									<el-select v-model="scope.row.type" size="small">
										<el-option label="string" value="string" />
										<el-option label="number" value="number" />
										<el-option label="bool" value="bool" />
									</el-select>
								</template>
							</el-table-column>
							<el-table-column label="必填" width="62">
								<template #default="scope">
									<el-switch v-model="scope.row.required" size="small" />
								</template>
							</el-table-column>
							<el-table-column label="敏感" width="62">
								<template #default="scope">
									<el-switch v-model="scope.row.sensitive" size="small" @change="onVarSensitiveChange(scope.row)" />
								</template>
							</el-table-column>
							<el-table-column label="默认值" min-width="130">
								<template #default="scope">
									<el-input
										v-model="scope.row.defaultValue"
										size="small"
										:disabled="scope.row.sensitive"
										:placeholder="scope.row.sensitive ? '仅来自变量集' : '默认值（可选）'"
									/>
								</template>
							</el-table-column>
							<el-table-column label="说明" min-width="140">
								<template #default="scope">
									<el-input v-model="scope.row.description" size="small" placeholder="说明（可选）" maxlength="200" />
								</template>
							</el-table-column>
							<el-table-column label="" width="56">
								<template #default="scope">
									<el-button size="small" text type="danger" @click="onRemoveVar(scope.$index)">删除</el-button>
								</template>
							</el-table-column>
						</el-table>
					</div>
					<div class="muted mt8">敏感变量不能设置默认值，其值只能来自变量集；隐藏字段输入将标记为敏感，预览与下发内容会自动掩码。</div>
				</div>
			</div>
		</div>

		<template #footer>
			<div class="editor-footer">
				<span class="footer-tip">保存后生成不可变版本，需发布后才能在配置项中下发</span>
				<div class="footer-actions">
					<el-button @click="state.visible = false">关闭</el-button>
					<el-button plain type="primary" v-auths="['config:template:preview']" @click="onOpenPreview">渲染预览</el-button>
					<el-button v-if="state.mode === 'edit'" v-auths="['config:template:version-list']" @click="onOpenVersions">版本历史</el-button>
					<el-button
						v-if="state.mode === 'create'"
						type="primary"
						:loading="state.saving"
						:disabled="state.saving"
						v-auths="['config:template:add']"
						@click="onSaveVersion"
					>
					保存为新版本
					</el-button>
					<el-button
						v-else
						type="primary"
						:loading="state.saving"
						:disabled="state.saving"
						v-auths="['config:template:version-save']"
						@click="onSaveVersion"
					>
					保存为新版本
					</el-button>
				</div>
			</div>
		</template>

		<!-- 渲染预览 -->
		<el-dialog v-model="state.previewVisible" title="渲染预览" width="860px" append-to-body :close-on-click-modal="false">
			<div class="preview-toolbar">
				<el-select
					v-if="canUseVarOptions"
					v-model="state.previewVarSetId"
					size="default"
					placeholder="变量集（可选）"
					style="width: 190px"
					clearable
					filterable
				>
					<el-option v-for="item in state.varSetOptions" :key="item.id" :label="item.name" :value="item.id" />
				</el-select>
				<el-select
					v-if="canUseTargetOptions"
					v-model="state.previewHostId"
					size="default"
					placeholder="示例主机（host.* 变量需要）"
					style="width: 230px"
					clearable
					filterable
				>
					<el-option v-for="item in state.hostOptions" :key="item.id" :label="`${item.name}（${item.ip}）`" :value="item.id" />
				</el-select>
				<span v-if="!canUseVarOptions" class="muted">无变量集下拉权限，已隐藏变量集选择</span>
				<span v-if="!canUseTargetOptions" class="muted">无目标主机下拉权限，无法选择示例主机</span>
			</div>
			<div class="override-rows">
				<div class="section-title">覆盖变量（非敏感，可选）</div>
				<div v-for="(row, index) in state.previewOverrides" :key="index" class="override-row">
					<el-input v-model="row.key" size="small" placeholder="变量名" style="width: 200px" />
					<el-input v-model="row.value" size="small" placeholder="覆盖值" style="flex: 1" />
					<el-button size="small" text type="danger" @click="state.previewOverrides.splice(index, 1)">删除</el-button>
				</div>
				<el-button size="small" text type="primary" @click="state.previewOverrides.push({ key: '', value: '' })">添加覆盖变量</el-button>
				<el-button size="small" type="primary" class="ml10" :loading="state.previewLoading" @click="runPreview">执行预览</el-button>
			</div>

			<div v-if="state.preview" class="preview-result">
				<div class="preview-head">
					<el-tag v-if="state.preview.masked" type="warning" size="small">含敏感变量，已掩码</el-tag>
					<span class="footer-tip">敏感值过短时可能出现局部误掩码，仅影响展示文本</span>
				</div>
				<div v-if="state.preview.errors && state.preview.errors.length" class="error-list">
					<div v-for="(err, i) in state.preview.errors" :key="i" class="error-line">{{ err }}</div>
				</div>
				<div v-if="state.preview.warnings && state.preview.warnings.length" class="warning-list">
					<div v-for="(warn, i) in state.preview.warnings" :key="i" class="warning-line">{{ warn }}</div>
				</div>
				<div class="section-title">渲染结果（掩码）</div>
				<pre class="code-pre">{{ state.preview.rendered || '（空）' }}</pre>
				<div class="section-title">变量来源</div>
				<el-table :data="state.preview.variables || []" size="small" border style="width: 100%">
					<template #empty><div class="muted">无变量</div></template>
					<el-table-column prop="name" label="变量名" width="150" show-overflow-tooltip />
					<el-table-column label="来源" width="100">
						<template #default="scope">
							<el-tag :type="varSourceTag(scope.row.source)" size="small">{{ varSourceLabel(scope.row.source) }}</el-tag>
						</template>
					</el-table-column>
					<el-table-column label="值（掩码）" min-width="140" show-overflow-tooltip>
						<template #default="scope"><span class="mono-text">{{ scope.row.value || '—' }}</span></template>
					</el-table-column>
					<el-table-column label="默认值" min-width="110" show-overflow-tooltip>
						<template #default="scope"><span class="mono-text">{{ scope.row.defaultValue || '—' }}</span></template>
					</el-table-column>
					<el-table-column label="使用" width="80">
						<template #default="scope">
							<el-tag v-if="scope.row.used === false" type="info" size="small">未使用</el-tag>
							<span v-else class="muted">已使用</span>
						</template>
					</el-table-column>
				</el-table>
			</div>
			<template #footer>
				<el-button @click="state.previewVisible = false">关闭</el-button>
			</template>
		</el-dialog>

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
				<el-button size="small" plain type="primary" class="ml10" v-auths="['config:template:diff']" :disabled="!state.diffFromId || !state.diffToId || state.diffFromId === state.diffToId" @click="onOpenDiff">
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
						<el-button size="small" text type="primary" v-auths="['config:template:version-detail']" @click="onViewVersion(scope.row)">查看</el-button>
						<el-button
							size="small"
							text
							type="primary"
							v-auths="['config:template:publish']"
							@click="onPublishVersion(scope.row)"
						>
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
					<div class="section-title">模板内容</div>
					<pre class="code-pre">{{ state.viewVersion.content || '（空）' }}</pre>
					<div class="section-title">变量定义</div>
					<el-table :data="viewVariables" size="small" border style="width: 100%">
						<template #empty><div class="muted">无变量定义</div></template>
						<el-table-column prop="name" label="变量名" width="140" show-overflow-tooltip />
						<el-table-column prop="type" label="类型" width="80" />
						<el-table-column label="必填" width="70"><template #default="scope">{{ scope.row.required ? '是' : '否' }}</template></el-table-column>
						<el-table-column label="敏感" width="70"><template #default="scope">{{ scope.row.sensitive ? '是' : '否' }}</template></el-table-column>
						<el-table-column prop="defaultValue" label="默认值" min-width="120" show-overflow-tooltip />
						<el-table-column prop="description" label="说明" min-width="140" show-overflow-tooltip />
					</el-table>
				</div>
			</div>
			<template #footer>
				<el-button @click="state.viewVisible = false">关闭</el-button>
			</template>
		</el-dialog>

		<!-- 版本对比 -->
		<el-dialog v-model="state.diffVisible" title="版本对比" width="920px" append-to-body>
			<div v-loading="state.diffLoading">
				<DiffView v-if="state.diff" :diff="state.diff" />
			</div>
			<template #footer>
				<el-button @click="state.diffVisible = false">关闭</el-button>
			</template>
		</el-dialog>
	</el-drawer>
</template>

<script setup lang="ts" name="configTemplateEditor">
import { computed, reactive, ref } from 'vue';
import { ElMessage } from 'element-plus';
import { Codemirror } from 'vue-codemirror';
import { nginx } from '@codemirror/legacy-modes/mode/nginx';
import { StreamLanguage } from '@codemirror/language';
import { useConfigApi } from '/@/api/config';
import type {
	ConfigHostOptionType,
	ConfigVariableDefType,
	ConfigVersionDiffType,
	ConfigVersionItemType,
	ConfigVarSetOptionType,
	RowConfigTemplateType,
} from '/@/types/views';
import {
	asArray,
	CONFIG_TEMPLATE_CATEGORIES,
	confirmConfigAction,
	extractTemplateVars,
	formatShortTime,
	formatTime,
	getConfigErrorStatus,
	handleConfigActionError,
	hasConfigPerm,
	isTruthyFlag,
	varSourceLabel,
	varSourceTag,
} from '/@/views/config/components/dict';
import DiffView from '/@/views/config/components/DiffView.vue';

const emit = defineEmits(['refresh']);
const configApi = useConfigApi();

const extensions = [StreamLanguage.define(nginx as any)];

const createVarRow = (name = ''): ConfigVariableDefType => ({
	name,
	type: 'string',
	required: false,
	sensitive: false,
	defaultValue: '',
	description: '',
});

const normalizeVarDefs = (input: any): ConfigVariableDefType[] => {
	return asArray<any>(input).map((item) => ({
		name: String(item?.name || ''),
		type: item?.type === 'number' || item?.type === 'bool' ? item.type : 'string',
		required: isTruthyFlag(item?.required),
		sensitive: isTruthyFlag(item?.sensitive),
		defaultValue: item?.defaultValue === undefined || item?.defaultValue === null ? '' : String(item.defaultValue),
		description: item?.description || '',
	}));
};

const variables = ref<ConfigVariableDefType[]>([]);

const state = reactive({
	visible: false,
	mode: 'create' as 'create' | 'edit',
	loading: false,
	saving: false,
	templateId: 0,
	templateName: '',
	versionId: 0,
	versionNo: 0,
	latestVersionNo: 0,
	publishedVersionId: 0,
	publishedVersionNo: 0,
	content: '',
	remark: '',
	name: '',
	category: 'app',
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
	previewVisible: false,
	previewLoading: false,
	preview: null as any,
	previewVarSetId: undefined as number | undefined,
	previewHostId: undefined as number | undefined,
	previewOverrides: [{ key: '', value: '' }],
	varSetOptions: [] as ConfigVarSetOptionType[],
	hostOptions: [] as ConfigHostOptionType[],
	previewOptionsLoaded: false,
});

const drawerTitle = computed(() => (state.mode === 'create' ? '新建配置模板' : `模板编辑：${state.templateName}`));
const canUseVarOptions = computed(() => hasConfigPerm('config:var:options'));
const canUseTargetOptions = computed(() => hasConfigPerm('config:target:options'));

const usedVars = computed(() => extractTemplateVars(state.content));
const undeclaredVars = computed(() => {
	const declared = new Set(variables.value.map((item) => String(item.name || '').trim()));
	return usedVars.value.filter((name) => !declared.has(name));
});
const viewVariables = computed(() => normalizeVarDefs(state.viewVersion?.variableDefs));

const resetState = () => {
	state.loading = false;
	state.saving = false;
	state.templateId = 0;
	state.templateName = '';
	state.versionId = 0;
	state.versionNo = 0;
	state.latestVersionNo = 0;
	state.publishedVersionId = 0;
	state.publishedVersionNo = 0;
	state.content = '';
	state.remark = '';
	state.name = '';
	state.category = 'app';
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
	state.previewVisible = false;
	state.preview = null;
	state.previewVarSetId = undefined;
	state.previewHostId = undefined;
	state.previewOptionsLoaded = false;
	state.varSetOptions = [];
	state.hostOptions = [];
	state.previewOverrides = [{ key: '', value: '' }];
	variables.value = [];
};

const applyVersion = (version: any) => {
	state.versionId = version?.id || 0;
	state.versionNo = version?.versionNo || 0;
	state.content = version?.content || '';
	variables.value = normalizeVarDefs(version?.variableDefs);
	state.remark = '';
};

const loadDetail = async () => {
	if (!state.templateId) return;
	state.loading = true;
	try {
		const res = await configApi.getTemplateDetail({ id: state.templateId });
		if (res && res.code === 200 && res.data) {
			const data = res.data;
			state.templateName = data.template?.name || state.templateName;
			state.publishedVersionId = data.publishedVersionId || data.template?.publishedVersionId || 0;
			state.publishedVersionNo = data.template?.publishedVersionNo || 0;
			state.latestVersionNo = data.latestVersionNo || data.template?.versionCount || 0;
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

const open = async (template?: RowConfigTemplateType | null) => {
	resetState();
	state.visible = true;
	if (!template) {
		state.mode = 'create';
		return;
	}
	state.mode = 'edit';
	state.templateId = template.id;
	state.templateName = template.name;
	state.publishedVersionId = template.publishedVersionId || 0;
	state.publishedVersionNo = template.publishedVersionNo || 0;
	await loadDetail();
};

const validateVariables = (): boolean => {
	const names = new Set<string>();
	for (let i = 0; i < variables.value.length; i++) {
		const row = variables.value[i];
		const name = String(row.name || '').trim();
		if (!/^[A-Za-z_][A-Za-z0-9_]{0,63}$/.test(name)) {
			ElMessage.warning(`第 ${i + 1} 个变量名不合法：需以字母或下划线开头，仅含字母、数字、下划线，长度不超过 64`);
			return false;
		}
		if (names.has(name)) {
			ElMessage.warning(`变量名重复：${name}`);
			return false;
		}
		names.add(name);
		if (row.sensitive && String(row.defaultValue || '') !== '') {
			ElMessage.warning(`敏感变量「${name}」不能设置默认值`);
			return false;
		}
	}
	return true;
};

const buildVariableDefs = () =>
	variables.value.map((row) => ({
		name: String(row.name || '').trim(),
		type: row.type || 'string',
		required: !!row.required,
		sensitive: !!row.sensitive,
		defaultValue: row.sensitive ? '' : String(row.defaultValue ?? ''),
		description: String(row.description || ''),
	}));

const onAddVar = () => {
	variables.value.push(createVarRow());
};

const onRemoveVar = (index: number) => {
	variables.value.splice(index, 1);
};

const onVarSensitiveChange = (row: ConfigVariableDefType) => {
	if (row.sensitive) row.defaultValue = '';
};

const onSyncVariables = () => {
	const existing = new Set(variables.value.map((item) => String(item.name || '').trim()));
	undeclaredVars.value.forEach((name) => {
		if (!existing.has(name)) variables.value.push(createVarRow(name));
	});
};

const onSaveVersion = async () => {
	if (state.saving) return;
	if (state.mode === 'create' && !state.name.trim()) {
		ElMessage.warning('请输入模板名称');
		return;
	}
	if (!state.remark.trim()) {
		ElMessage.warning(state.mode === 'create' ? '请填写初始版本变更说明' : '请填写新版本变更说明');
		return;
	}
	if (!validateVariables()) return;
	state.saving = true;
	try {
		const variableDefs = JSON.stringify(buildVariableDefs());
		if (state.mode === 'create') {
			const res = await configApi.addTemplate({
				name: state.name.trim(),
				category: state.category.trim(),
				description: state.description,
				enabled: state.enabled,
				content: state.content,
				variableDefs,
				remark: state.remark.trim(),
			});
			if (res && res.code === 200) {
				ElMessage.success(`已创建模板并保存 v${res.data?.versionNo || 1}`);
				state.visible = false;
				emit('refresh');
			} else if (res && res.msg) {
				ElMessage.error(res.msg);
			}
			return;
		}
		const res = await configApi.saveTemplateVersion({
			templateId: state.templateId,
			content: state.content,
			variableDefs,
			remark: state.remark.trim(),
		});
		if (res && res.code === 200) {
			ElMessage.success(`已保存 v${res.data?.versionNo || ''}`);
			state.versionId = res.data?.versionId || state.versionId;
			state.versionNo = res.data?.versionNo || state.versionNo + 1;
			state.latestVersionNo = Math.max(state.latestVersionNo, state.versionNo);
			state.remark = '';
			emit('refresh');
		} else if (res && res.msg) {
			ElMessage.error(res.msg);
		}
	} catch (error) {
		if (getConfigErrorStatus(error) === 409 || getConfigErrorStatus(error) === 403) {
			handleConfigActionError(error, () => emit('refresh'));
		}
	} finally {
		state.saving = false;
	}
};

// --- 渲染预览 ---
const loadPreviewOptions = async () => {
	if (state.previewOptionsLoaded) return;
	state.previewOptionsLoaded = true;
	if (canUseVarOptions.value) {
		try {
			const res = await configApi.getVarSetOptions({});
			if (res && res.code === 200) state.varSetOptions = res.data || [];
		} catch (error) {
			// 拦截器已提示
		}
	}
	if (canUseTargetOptions.value) {
		try {
			const res = await configApi.getTargetOptions({});
			if (res && res.code === 200) state.hostOptions = res.data?.hosts || [];
		} catch (error) {
			// 拦截器已提示
		}
	}
};

const onOpenPreview = async () => {
	state.preview = null;
	state.previewVisible = true;
	await loadPreviewOptions();
};

const runPreview = async () => {
	if (state.previewLoading) return;
	if (state.mode === 'edit' && !state.content && !state.templateId) return;
	if (variables.value.length > 0 && !validateVariables()) return;
	const overrides: Record<string, string> = {};
	state.previewOverrides.forEach((row) => {
		const key = String(row.key || '').trim();
		if (key) overrides[key] = row.value;
	});
	state.previewLoading = true;
	try {
		const res = await configApi.previewTemplateRender({
			templateId: state.templateId || undefined,
			content: state.content,
			variableDefs: JSON.stringify(buildVariableDefs()),
			varSetId: state.previewVarSetId || undefined,
			overrides,
			hostId: state.previewHostId || undefined,
		});
		if (res && res.code === 200) {
			state.preview = res.data || { rendered: '', masked: false, variables: [], errors: [], warnings: [] };
		}
	} catch (error) {
		handleConfigActionError(error);
	} finally {
		state.previewLoading = false;
	}
};

// --- 版本历史 ---
const refreshPublishedFlag = (version: ConfigVersionItemType) => {
	return isTruthyFlag(version.published) || version.id === state.publishedVersionId;
};

const isPublished = (version: ConfigVersionItemType) => refreshPublishedFlag(version);

const isRollbackTarget = (version: ConfigVersionItemType) => {
	return state.publishedVersionNo > 0 && version.versionNo < state.publishedVersionNo;
};

const loadVersions = async () => {
	if (!state.templateId) return;
	state.versionLoading = true;
	try {
		const res = await configApi.getTemplateVersionList({ templateId: state.templateId });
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
		const res = await configApi.getTemplateVersionDetail({ templateId: state.templateId, versionId: version.id });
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
		const res = await configApi.getTemplateVersionDiff({
			templateId: state.templateId,
			fromVersionId: state.diffFromId,
			toVersionId: state.diffToId,
		});
		if (res && res.code === 200) state.diff = res.data || null;
	} catch (error) {
		handleConfigActionError(error, () => state.diffVisible = false);
	} finally {
		state.diffLoading = false;
	}
};

const onPublishVersion = async (version: ConfigVersionItemType) => {
	const rollback = isRollbackTarget(version);
	const message = rollback
		? `确认将 v${version.versionNo} 设为当前发布版本？该操作属于回滚（当前发布版本 v${state.publishedVersionNo} → v${version.versionNo}），已有预览任务不受影响。`
		: `确认将 v${version.versionNo} 设为当前发布版本？发布后配置项下发将使用该版本内容。`;
	if (!(await confirmConfigAction(message, rollback ? '回滚版本' : '发布版本'))) return;
	try {
		const res = await configApi.publishTemplateVersion({ templateId: state.templateId, versionId: version.id });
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
.template-editor {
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
	grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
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
	height: 460px;
	font-size: 13px;
}

.codemirror-box :deep(.cm-scroller) {
	font-family: var(--og-font-mono, Consolas, monospace);
}

.vars-head {
	display: flex;
	align-items: center;
	justify-content: space-between;
	margin-bottom: 8px;
}

.vars-actions {
	display: flex;
	gap: 8px;
}

.section-title {
	font-size: 13px;
	font-weight: 600;
	color: var(--el-text-color-primary);
	margin: 12px 0 8px;
}

.vars-table-wrap {
	max-height: 440px;
	overflow-y: auto;
}

.muted {
	font-size: 12px;
	line-height: 1.6;
	color: var(--el-text-color-secondary);
}

.mono-text {
	font-family: var(--og-font-mono, Consolas, monospace);
	font-size: 12px;
}

.mt8 {
	margin-top: 8px;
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

.preview-toolbar {
	display: flex;
	align-items: center;
	flex-wrap: wrap;
	gap: 10px;
	margin-bottom: 10px;
}

.override-rows {
	margin-bottom: 10px;
}

.override-row {
	display: flex;
	align-items: center;
	gap: 8px;
	margin-bottom: 6px;
}

.preview-head {
	display: flex;
	align-items: center;
	gap: 10px;
	margin-bottom: 8px;
}

.error-list {
	margin-bottom: 8px;
}

.error-line {
	font-size: 12px;
	line-height: 1.7;
	color: var(--og-negative, var(--el-color-danger));
}

.warning-list {
	margin-bottom: 8px;
}

.warning-line {
	font-size: 12px;
	line-height: 1.7;
	color: var(--og-warning, var(--el-color-warning));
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
