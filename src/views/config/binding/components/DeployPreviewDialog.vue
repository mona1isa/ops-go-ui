<template>
	<el-dialog v-model="state.visible" :title="`下发预览：${state.bindingName || ''}`" width="880px" :close-on-click-modal="false">
		<div v-loading="state.loading" class="deploy-preview">
			<el-alert
				v-if="state.backupEnabled === '0'"
				type="warning"
				:closable="false"
				show-icon
				class="mb10"
				title="该配置项已关闭替换前备份，校验或重载失败时将无法自动恢复原文件"
			/>
			<el-alert
				v-else
				type="info"
				:closable="false"
				show-icon
				class="mb10"
				title="预览阶段不会产生任何远端变更；确认后按「备份 → 临时文件 → 原子替换 → 校验 → 重载」执行，校验或重载失败会自动回滚到备份文件"
			/>

			<el-alert v-if="state.errorMsg" type="error" :closable="false" show-icon class="mb10" :title="state.errorMsg" />

			<template v-if="state.preview">
				<div class="preview-summary">
					<span>预览任务 #{{ state.preview.taskId }}</span>
					<span>目标主机 {{ (state.preview.hosts || []).length }} 台</span>
					<span>渲染内容与变量值均为掩码展示</span>
				</div>

				<div class="section-title">主机渲染结果</div>
				<el-collapse v-if="(state.preview.hosts || []).length > 0" v-model="state.expandedHosts">
					<el-collapse-item v-for="host in state.preview.hosts || []" :key="host.instanceId" :name="host.instanceId">
						<template #title>
							<span class="host-title">{{ host.instanceName }}（{{ host.instanceIp }}）</span>
							<span class="host-meta">凭证：{{ host.keyName || '—' }}</span>
						</template>
						<div class="section-title">渲染内容（掩码）</div>
						<pre class="code-pre">{{ host.renderedPreview || '（空）' }}</pre>

						<div class="section-title">该主机变量快照</div>
						<el-table :data="asArray<any>(host.varsSnapshot)" size="small" border style="width: 100%" class="mb10">
							<template #empty><div class="muted">无变量快照</div></template>
							<el-table-column prop="name" label="变量名" width="150" show-overflow-tooltip />
							<el-table-column label="来源" width="95">
								<template #default="scope">
									<el-tag :type="varSourceTag(scope.row.source)" size="small">{{ varSourceLabel(scope.row.source) }}</el-tag>
								</template>
							</el-table-column>
							<el-table-column label="值（掩码）" min-width="130" show-overflow-tooltip>
								<template #default="scope"><span class="mono-text">{{ scope.row.value || '—' }}</span></template>
							</el-table-column>
							<el-table-column label="敏感" width="70">
								<template #default="scope">
									<el-tag v-if="scope.row.sensitive" type="warning" size="small" effect="plain">敏感</el-tag>
									<span v-else class="muted">—</span>
								</template>
							</el-table-column>
						</el-table>

						<div class="section-title">命令步骤预览</div>
						<el-table :data="asArray<any>(host.commandsPreview)" size="small" border style="width: 100%">
							<template #empty><div class="muted">无命令步骤</div></template>
							<el-table-column prop="step" label="步骤" width="100" />
							<el-table-column prop="title" label="说明" width="150" show-overflow-tooltip />
							<el-table-column label="命令" min-width="320">
								<template #default="scope"><span class="mono-text nowrap">{{ scope.row.command || '—' }}</span></template>
							</el-table-column>
						</el-table>
					</el-collapse-item>
				</el-collapse>
				<div v-else class="muted">没有可下发的主机</div>

				<template v-if="(state.preview.vars || []).length > 0">
					<div class="section-title">变量来源</div>
					<el-table :data="state.preview.vars || []" size="small" border style="width: 100%">
						<el-table-column prop="name" label="变量名" width="160" show-overflow-tooltip />
						<el-table-column label="来源" width="100">
							<template #default="scope">
								<el-tag :type="varSourceTag(scope.row.source)" size="small">{{ varSourceLabel(scope.row.source) }}</el-tag>
							</template>
						</el-table-column>
						<el-table-column label="值（掩码）" min-width="150" show-overflow-tooltip>
							<template #default="scope"><span class="mono-text">{{ scope.row.value || '—' }}</span></template>
						</el-table-column>
						<el-table-column label="默认值" min-width="120" show-overflow-tooltip>
							<template #default="scope"><span class="mono-text">{{ scope.row.defaultValue || '—' }}</span></template>
						</el-table-column>
					</el-table>
				</template>
			</template>
		</div>
		<template #footer>
			<el-button @click="state.visible = false">取消</el-button>
			<el-button plain type="primary" :loading="state.loading" :disabled="state.loading || state.confirming" @click="loadPreview">重新预览</el-button>
			<el-button
				type="primary"
				v-auths="['config:deploy:confirm']"
				:loading="state.confirming"
				:disabled="!state.preview?.taskId || state.loading || state.confirming"
				@click="onConfirm"
			>
				确认下发
			</el-button>
		</template>
	</el-dialog>
</template>

<script setup lang="ts" name="configDeployPreviewDialog">
import { reactive } from 'vue';
import { ElMessage } from 'element-plus';
import { useConfigApi } from '/@/api/config';
import type { ConfigDeployPreviewType, RowConfigBindingType } from '/@/types/views';
import {
	asArray,
	confirmConfigAction,
	getConfigErrorMessage,
	getConfigErrorStatus,
	handleConfigActionError,
	varSourceLabel,
	varSourceTag,
} from '/@/views/config/components/dict';

const emit = defineEmits(['refresh', 'confirmed']);
const configApi = useConfigApi();

const state = reactive({
	visible: false,
	loading: false,
	confirming: false,
	bindingId: 0,
	bindingName: '',
	backupEnabled: '',
	errorMsg: '',
	preview: null as ConfigDeployPreviewType | null,
	expandedHosts: [] as number[],
});

const open = (binding: RowConfigBindingType) => {
	state.bindingId = binding.id;
	state.bindingName = binding.name;
	state.backupEnabled = binding.backupEnabled ?? '';
	state.preview = null;
	state.errorMsg = '';
	state.expandedHosts = [];
	state.visible = true;
	loadPreview();
};

const loadPreview = async () => {
	if (!state.bindingId || state.loading) return;
	state.loading = true;
	state.errorMsg = '';
	state.preview = null;
	try {
		const res = await configApi.previewDeploy({ bindingId: state.bindingId });
		if (res && res.code === 200 && res.data) {
			state.preview = res.data;
			state.expandedHosts = (res.data.hosts || []).slice(0, 1).map((host) => host.instanceId);
		} else if (res && res.msg) {
			state.errorMsg = res.msg;
		}
	} catch (error) {
		state.errorMsg = getConfigErrorMessage(error, '下发预览失败');
		handleConfigActionError(error, () => {
			emit('refresh');
		});
	} finally {
		state.loading = false;
	}
};

const onConfirm = async () => {
	if (state.confirming) return;
	const taskId = state.preview?.taskId;
	if (!taskId) return;
	const hostCount = (state.preview?.hosts || []).length;
	if (!(await confirmConfigAction(`将向 ${hostCount} 台主机写入配置并执行校验/重载，确认执行？`, '确认下发'))) return;
	state.confirming = true;
	try {
		const res = await configApi.confirmDeploy({ taskId });
		if (res && res.code === 200) {
			ElMessage.success('已确认下发，任务正在执行');
			state.visible = false;
			emit('confirmed', taskId);
			emit('refresh');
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
		state.confirming = false;
	}
};

defineExpose({ open });
</script>

<style scoped lang="scss">
.preview-summary {
	display: flex;
	flex-wrap: wrap;
	gap: 16px;
	font-size: 12px;
	color: var(--el-text-color-secondary);
	margin-bottom: 8px;
}

.section-title {
	font-size: 13px;
	font-weight: 600;
	color: var(--el-text-color-primary);
	margin: 12px 0 8px;
}

.host-title {
	font-weight: 600;
	color: var(--el-text-color-primary);
}

.host-meta {
	margin-left: 12px;
	font-size: 12px;
	color: var(--el-text-color-secondary);
}

.code-pre {
	margin: 0;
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

.mono-text {
	font-family: var(--og-font-mono, Consolas, monospace);
	font-size: 12px;
}

.nowrap {
	white-space: nowrap;
}

.muted {
	font-size: 12px;
	color: var(--el-text-color-secondary);
}

.mb10 {
	margin-bottom: 10px;
}
</style>
