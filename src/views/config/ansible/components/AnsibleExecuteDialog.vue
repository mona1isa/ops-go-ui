<template>
	<el-dialog v-model="state.visible" :title="`执行 Playbook：${state.playbookName || ''}`" width="900px" :close-on-click-modal="false">
		<el-alert
			v-if="!available"
			type="warning"
			:closable="false"
			show-icon
			class="mb10"
			:title="statusMessage || '当前 Ops-Go 服务器未安装 ansible-playbook（控制节点依赖），无法执行 Playbook'"
		/>
		<el-alert
			type="warning"
			:closable="false"
			show-icon
			class="mb10"
			title="Playbook 可在目标机执行任意命令，等同高权限运维操作；执行前请先预览并仔细核对内容与目标主机。"
		/>

		<el-form :model="state" label-width="90px">
			<el-row :gutter="16">
				<el-col :span="12" class="mb12">
					<el-form-item label="执行版本">
						<el-select v-model="state.versionId" placeholder="请选择版本" class="w100" filterable>
							<el-option v-for="item in versionOptions" :key="item.id" :label="`v${item.versionNo}${item.versionNo === state.publishedVersionNo ? '（当前发布）' : ''}`" :value="item.id" />
						</el-select>
						<div v-if="!canUseVersionList" class="form-tip">当前账号缺少版本列表权限（config:ansible:version-list），仅能使用当前发布版本</div>
					</el-form-item>
				</el-col>
				<el-col :span="12" class="mb12">
					<el-form-item label="目标类型">
						<el-radio-group v-model="state.targetType" @change="onTargetTypeChange">
							<el-radio v-for="item in CONFIG_TARGET_TYPE_OPTIONS" :key="item.value" :label="item.value">{{ item.label }}</el-radio>
						</el-radio-group>
					</el-form-item>
				</el-col>
				<el-col :span="24" class="mb12">
					<el-form-item label="目标" required>
						<TargetSelector v-model="state.targetIds" :target-type="state.targetType" />
					</el-form-item>
				</el-col>
				<el-col :span="12" class="mb12" v-if="canUseVarOptions">
					<el-form-item label="变量集">
						<el-select v-model="state.varSetId" placeholder="不使用变量集" class="w100" clearable filterable>
							<el-option v-for="item in state.varSetOptions" :key="item.id" :label="item.name" :value="item.id" />
						</el-select>
						<div v-if="!canUseVarOptions" class="form-tip">当前账号缺少变量集下拉权限（config:var:options）</div>
					</el-form-item>
				</el-col>
				<el-col :span="12" class="mb12">
					<el-form-item label="Check 模式">
						<el-switch v-model="state.checkMode" active-value="1" inactive-value="0" inline-prompt active-text="开" inactive-text="关" />
						<div class="form-tip">Ansible dry-run，仅模拟不修改目标机；部分任务不支持检查模式</div>
					</el-form-item>
				</el-col>
				<el-col :span="24" class="mb12">
					<el-form-item label="额外变量">
						<el-input
							v-model="state.extraVarsText"
							type="textarea"
							:rows="4"
							placeholder='JSON 对象，如 {"env": "prod"}；仅允许非敏感变量，敏感变量请保存到变量集'
							class="json-input"
						/>
						<div class="form-tip">额外变量优先级最高，只允许非敏感字段；不能覆盖变量集中的敏感变量</div>
					</el-form-item>
				</el-col>
				<el-col :span="12" class="mb12">
					<el-form-item label="超时">
						<el-input-number v-model="state.timeout" :min="10" :max="3600" controls-position="right" class="w100" />
						<div class="form-tip">秒，范围 10–3600</div>
					</el-form-item>
				</el-col>
			</el-row>
		</el-form>

		<div class="action-row">
			<el-button size="default" plain type="primary" :loading="state.previewLoading" :disabled="state.previewLoading || state.executing" @click="onPreview">
				预览
			</el-button>
			<span class="form-tip">执行前必须先预览；表单变更后需要重新预览</span>
		</div>

		<el-alert v-if="state.errorMsg" type="error" :closable="false" show-icon class="mb10" :title="state.errorMsg" />

		<template v-if="state.preview">
			<el-divider content-position="left">执行预览</el-divider>
			<el-alert
				v-if="!state.preview.ansibleAvailable"
				type="warning"
				:closable="false"
				show-icon
				class="mb10"
				:title="statusMessage || '当前 Ops-Go 服务器未安装 ansible-playbook，无法执行；仍可查看预览'"
			/>
			<el-alert
				v-if="state.previewKey !== currentKey"
				type="info"
				:closable="false"
				show-icon
				class="mb10"
				title="表单已修改，请重新预览后再执行"
			/>

			<div class="preview-line">
				<span>Playbook 版本：v{{ state.preview.playbook?.versionNo }}</span>
				<span>内容哈希：<span class="mono-text">{{ state.preview.playbook?.contentHash || '—' }}</span></span>
				<el-tag v-if="isTruthyFlag(state.preview.checkMode)" type="warning" size="small" effect="plain">Check 模式</el-tag>
			</div>

			<el-alert
				v-for="(warn, index) in state.preview.warnings || []"
				:key="index"
				type="warning"
				:closable="false"
				show-icon
				class="mb10"
				:title="warn"
			/>

			<div class="section-title">执行命令（占位路径）</div>
			<pre class="code-pre">{{ state.preview.command || '—' }}</pre>

			<el-collapse class="mb10">
				<el-collapse-item title="Playbook 内容（执行前复核）" name="content">
					<pre class="code-pre">{{ state.preview.playbookContent || '（空）' }}</pre>
				</el-collapse-item>
			</el-collapse>

			<div class="section-title">Inventory 主机清单</div>
			<el-table :data="state.preview.inventory || []" size="small" border style="width: 100%" class="mb10">
				<template #empty><div class="muted">无目标主机</div></template>
				<el-table-column prop="alias" label="别名" width="110" />
				<el-table-column prop="name" label="主机名" min-width="130" show-overflow-tooltip />
				<el-table-column prop="ip" label="IP" width="120" show-overflow-tooltip />
				<el-table-column prop="port" label="端口" width="70" />
				<el-table-column prop="user" label="用户" width="100" show-overflow-tooltip />
				<el-table-column label="认证方式" width="90">
					<template #default="scope">{{ scope.row.authType === 'key' ? '密钥' : scope.row.authType === 'password' ? '密码' : scope.row.authType || '—' }}</template>
				</el-table-column>
			</el-table>

			<div class="section-title">变量来源（掩码）</div>
			<el-table :data="state.preview.vars || []" size="small" border style="width: 100%">
				<template #empty><div class="muted">无变量</div></template>
				<el-table-column prop="name" label="变量名" width="160" show-overflow-tooltip />
				<el-table-column label="来源" width="100">
					<template #default="scope">
						<el-tag :type="varSourceTag(scope.row.source)" size="small">{{ varSourceLabel(scope.row.source) }}</el-tag>
					</template>
				</el-table-column>
				<el-table-column label="值（掩码）" min-width="160" show-overflow-tooltip>
					<template #default="scope"><span class="mono-text">{{ scope.row.value || '—' }}</span></template>
				</el-table-column>
				<el-table-column label="敏感" width="70">
					<template #default="scope">
						<el-tag v-if="scope.row.sensitive" type="warning" size="small" effect="plain">敏感</el-tag>
						<span v-else class="muted">—</span>
					</template>
				</el-table-column>
			</el-table>
		</template>

		<template #footer>
			<el-button @click="state.visible = false">取消</el-button>
			<el-button type="primary" plain :loading="state.previewLoading" :disabled="state.previewLoading || state.executing" @click="onPreview">预览</el-button>
			<el-button
				type="primary"
				v-auths="['config:ansible:execute']"
				:loading="state.executing"
				:disabled="!canExecute || state.previewLoading"
				@click="onExecute"
			>
				确认执行
			</el-button>
		</template>
	</el-dialog>
</template>

<script setup lang="ts" name="configAnsibleExecuteDialog">
import { computed, reactive } from 'vue';
import { ElMessage } from 'element-plus';
import { useConfigApi } from '/@/api/config';
import type { ConfigAnsibleExecutePayload } from '/@/api/config';
import type {
	AnsibleExecutePreviewType,
	ConfigVarSetOptionType,
	ConfigVersionItemType,
	RowAnsiblePlaybookType,
} from '/@/types/views';
import {
	CONFIG_TARGET_TYPE_OPTIONS,
	confirmConfigAction,
	getConfigErrorMessage,
	getConfigErrorStatus,
	handleConfigActionError,
	hasConfigPerm,
	isJsonObjectText,
	isTruthyFlag,
	varSourceLabel,
	varSourceTag,
} from '/@/views/config/components/dict';
import TargetSelector from '/@/views/config/components/TargetSelector.vue';

const props = defineProps<{ available: boolean; statusMessage: string }>();
const emit = defineEmits(['executed', 'refresh']);
const configApi = useConfigApi();

const state = reactive({
	visible: false,
	playbookId: 0,
	playbookName: '',
	publishedVersionId: 0,
	publishedVersionNo: 0,
	versions: [] as ConfigVersionItemType[],
	versionId: undefined as number | undefined,
	targetType: 'host',
	targetIds: [] as number[],
	varSetId: undefined as number | undefined,
	varSetOptions: [] as ConfigVarSetOptionType[],
	extraVarsText: '{}',
	checkMode: '0',
	timeout: 300,
	previewLoading: false,
	executing: false,
	preview: null as AnsibleExecutePreviewType | null,
	previewKey: '',
	errorMsg: '',
	optionsLoaded: false,
});

const canUseVersionList = computed(() => hasConfigPerm('config:ansible:version-list'));
const canUseVarOptions = computed(() => hasConfigPerm('config:var:options'));

const versionOptions = computed(() => {
	const list = [...state.versions];
	if (state.versionId && !list.some((item) => item.id === state.versionId)) {
		list.unshift({
			id: state.versionId,
			versionNo: state.publishedVersionNo || 0,
			remark: '',
			createdBy: '',
			createdAt: '',
			published: true,
		});
	}
	return list;
});

const buildPayload = (): ConfigAnsibleExecutePayload | null => {
	const extraText = state.extraVarsText.trim();
	if (extraText && !isJsonObjectText(extraText)) return null;
	let extraVars: Record<string, any> = {};
	if (extraText) {
		try {
			extraVars = JSON.parse(extraText);
		} catch (error) {
			return null;
		}
	}
	if (!state.targetIds || state.targetIds.length === 0) return null;
	return {
		playbookId: state.playbookId,
		versionId: state.versionId || undefined,
		targetType: state.targetType,
		targetIds: [...state.targetIds],
		varSetId: state.varSetId || undefined,
		extraVars,
		checkMode: state.checkMode,
		timeout: Number(state.timeout) || 300,
	};
};

const currentKey = computed(() => {
	const payload = buildPayload();
	return payload ? JSON.stringify(payload) : '';
});

const canExecute = computed(() => {
	return (
		!!state.preview &&
		!!state.preview.ansibleAvailable &&
		props.available &&
		state.previewKey !== '' &&
		state.previewKey === currentKey.value &&
		!state.executing
	);
});

const loadOptions = async () => {
	if (state.optionsLoaded) return;
	state.optionsLoaded = true;
	if (canUseVersionList.value) {
		try {
			const res = await configApi.getAnsibleVersionList({ playbookId: state.playbookId });
			if (res && res.code === 200) {
				state.versions = res.data || [];
				if (!state.versionId && state.versions.length > 0) state.versionId = state.versions[0].id;
			}
		} catch (error) {
			// 降级为仅当前发布版本
		}
	}
	if (canUseVarOptions.value) {
		try {
			const res = await configApi.getVarSetOptions({});
			if (res && res.code === 200) state.varSetOptions = res.data || [];
		} catch (error) {
			// 降级为空
		}
	}
};

const open = async (playbook: RowAnsiblePlaybookType) => {
	state.playbookId = playbook.id;
	state.playbookName = playbook.name;
	state.publishedVersionId = playbook.publishedVersionId || 0;
	state.publishedVersionNo = playbook.publishedVersionNo || 0;
	state.versionId = playbook.publishedVersionId || undefined;
	state.versions = [];
	state.targetType = 'host';
	state.targetIds = [];
	state.varSetId = undefined;
	state.varSetOptions = [];
	state.extraVarsText = '{}';
	state.checkMode = '0';
	state.timeout = 300;
	state.preview = null;
	state.previewKey = '';
	state.errorMsg = '';
	state.optionsLoaded = false;
	state.visible = true;
	await loadOptions();
};

const onTargetTypeChange = () => {
	state.targetIds = [];
};

const onPreview = async () => {
	if (state.previewLoading) return;
	if (state.extraVarsText.trim() && !isJsonObjectText(state.extraVarsText)) {
		ElMessage.warning('额外变量必须是合法的 JSON 对象');
		return;
	}
	const payload = buildPayload();
	if (!payload) {
		ElMessage.warning('请选择版本与目标主机');
		return;
	}
	state.previewLoading = true;
	state.errorMsg = '';
	try {
		const res = await configApi.previewAnsibleExecute(payload);
		if (res && res.code === 200 && res.data) {
			state.preview = res.data;
			state.previewKey = JSON.stringify(payload);
		} else if (res && res.msg) {
			state.errorMsg = res.msg;
		}
	} catch (error) {
		state.errorMsg = getConfigErrorMessage(error, '执行预览失败');
		handleConfigActionError(error, () => {
			state.preview = null;
			state.previewKey = '';
		});
	} finally {
		state.previewLoading = false;
	}
};

const onExecute = async () => {
	if (state.executing) return;
	if (!state.preview) {
		ElMessage.warning('请先执行预览');
		return;
	}
	if (state.previewKey !== currentKey.value) {
		ElMessage.warning('表单已修改，请重新预览后再执行');
		return;
	}
	if (!canExecute.value) {
		ElMessage.warning(props.available ? 'Ansible 当前不可用，无法执行' : props.statusMessage || 'Ansible 当前不可用，无法执行');
		return;
	}
	const payload = buildPayload();
	if (!payload) return;
	const versionNo = versionOptions.value.find((item) => item.id === state.versionId)?.versionNo || state.publishedVersionNo || 0;
	const message = `将在目标主机上执行 Playbook「${state.playbookName}」v${versionNo}${
		state.checkMode === '1' ? '（Check 模式，仅模拟不修改目标机）' : ''
	}，共 ${state.targetIds.length} 个目标，确认执行？`;
	if (!(await confirmConfigAction(message, '执行 Playbook'))) return;
	state.executing = true;
	try {
		const res = await configApi.executeAnsible(payload);
		if (res && res.code === 200 && res.data?.runId) {
			ElMessage.success('已提交执行');
			state.visible = false;
			emit('executed', res.data.runId);
		} else if (res && res.msg) {
			ElMessage.error(res.msg);
		}
	} catch (error) {
		const status = getConfigErrorStatus(error);
		if (status === 403 || status === 409) {
			state.visible = false;
			emit('refresh');
		}
		handleConfigActionError(error, () => emit('refresh'));
	} finally {
		state.executing = false;
	}
};

defineExpose({ open });
</script>

<style scoped lang="scss">
.mb10 {
	margin-bottom: 10px;
}

.mb12 {
	margin-bottom: 12px;
}

.form-tip {
	font-size: 12px;
	line-height: 1.6;
	color: var(--el-text-color-secondary);
}

.muted {
	font-size: 12px;
	color: var(--el-text-color-secondary);
}

.mono-text {
	font-family: var(--og-font-mono, Consolas, monospace);
	font-size: 12px;
	word-break: break-all;
}

.json-input :deep(textarea) {
	font-family: var(--og-font-mono, Consolas, monospace);
	font-size: 12px;
}

.action-row {
	display: flex;
	align-items: center;
	gap: 12px;
	margin-bottom: 8px;
}

.section-title {
	font-size: 13px;
	font-weight: 600;
	color: var(--el-text-color-primary);
	margin: 12px 0 8px;
}

.preview-line {
	display: flex;
	align-items: center;
	flex-wrap: wrap;
	gap: 14px;
	font-size: 12px;
	color: var(--el-text-color-secondary);
	margin-bottom: 10px;
}

.code-pre {
	margin: 0 0 10px;
	padding: 10px 12px;
	font-family: var(--og-font-mono, Consolas, monospace);
	font-size: 12px;
	line-height: 1.7;
	white-space: pre;
	overflow: auto;
	max-height: 260px;
	background: var(--el-fill-color-lighter);
	border-radius: 6px;
}
</style>
