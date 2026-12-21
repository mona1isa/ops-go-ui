<template>
	<div class="layout-padding">
		<div class="layout-padding-view layout-padding-auto config-page">
			<el-card shadow="hover">
				<div class="app-search mb15">
					<el-select v-model="state.tableData.param.status" size="default" placeholder="状态" style="max-width: 125px" clearable>
						<el-option v-for="item in CONFIG_DEPLOY_STATUS_OPTIONS" :key="item.value" :label="item.label" :value="item.value" />
					</el-select>
					<el-select v-model="state.tableData.param.action" size="default" placeholder="动作" style="max-width: 110px; margin-left: 10px" clearable>
						<el-option v-for="item in CONFIG_DEPLOY_ACTION_OPTIONS" :key="item.value" :label="item.label" :value="item.value" />
					</el-select>
					<el-select
						v-if="canUseTemplateOptions"
						v-model="state.tableData.param.templateId"
						size="default"
						placeholder="模板"
						style="max-width: 160px; margin-left: 10px"
						clearable
						filterable
					>
						<el-option v-for="item in templateOptions" :key="item.id" :label="item.name" :value="item.id" />
					</el-select>
					<el-select
						v-if="canUseBindingList"
						v-model="state.tableData.param.bindingId"
						size="default"
						placeholder="配置项"
						style="max-width: 160px; margin-left: 10px"
						clearable
						filterable
					>
						<el-option v-for="item in bindingOptions" :key="item.id" :label="item.name" :value="item.id" />
					</el-select>
					<el-input
						v-model="state.tableData.param.keyword"
						size="default"
						placeholder="任务号 / 模板名"
						style="max-width: 170px; margin-left: 10px"
						clearable
						@keyup.enter="onSearch"
					/>
					<el-date-picker
						v-model="dateRange"
						type="daterange"
						range-separator="至"
						start-placeholder="创建开始日期"
						end-placeholder="创建结束日期"
						value-format="YYYY-MM-DD"
						style="width: 250px; margin-left: 10px"
					/>
					<el-button size="default" plain type="primary" class="ml10" @click="onSearch">
						<el-icon><ele-Search /></el-icon>
						查询
					</el-button>
					<el-button size="default" plain type="info" class="ml10" @click="onReset">
						<el-icon><ele-Refresh /></el-icon>
						重置
					</el-button>
				</div>

				<el-table :data="state.tableData.data" v-loading="state.tableData.loading" style="width: 100%">
					<template #empty>
						<el-empty :image-size="72" description="暂无下发记录" />
					</template>
					<el-table-column label="任务号" width="170">
						<template #default="scope">
							<el-link v-if="canViewDetail" type="primary" :underline="false" class="og-num" @click="onOpenDetail(scope.row.id)">{{ scope.row.taskNo }}</el-link>
							<span v-else class="og-num">{{ scope.row.taskNo }}</span>
						</template>
					</el-table-column>
					<el-table-column label="动作" width="130">
						<template #default="scope">
							<el-tag :type="deployActionTag(scope.row.action)" size="small">{{ deployActionLabel(scope.row.action) }}</el-tag>
							<div v-if="scope.row.action === 'rollback' && scope.row.sourceTaskId" class="cell-sub">
								<el-link v-if="canViewDetail" type="primary" :underline="false" @click="onOpenDetail(scope.row.sourceTaskId)">源任务 #{{ scope.row.sourceTaskId }}</el-link>
								<span v-else>源任务 #{{ scope.row.sourceTaskId }}</span>
							</div>
						</template>
					</el-table-column>
					<el-table-column label="模板与版本" min-width="170" show-overflow-tooltip>
						<template #default="scope">{{ scope.row.templateName || '—' }} · v{{ scope.row.templateVersionNo }}</template>
					</el-table-column>
					<el-table-column label="配置项" width="100">
						<template #default="scope">{{ scope.row.bindingId ? `#${scope.row.bindingId}` : '临时下发' }}</template>
					</el-table-column>
					<el-table-column label="状态" width="95">
						<template #default="scope">
							<el-tag :type="deployStatusTag(scope.row.status)" size="small">{{ deployStatusLabel(scope.row.status) }}</el-tag>
						</template>
					</el-table-column>
					<el-table-column label="成功 / 失败 / 总数" width="130">
						<template #default="scope">{{ scope.row.successHosts }} / {{ scope.row.failHosts }} / {{ scope.row.totalHosts }}</template>
					</el-table-column>
					<el-table-column prop="operatorName" label="操作人" width="105" show-overflow-tooltip />
					<el-table-column label="创建时间" width="145">
						<template #default="scope">{{ formatShortTime(scope.row.createdAt) }}</template>
					</el-table-column>
					<el-table-column label="耗时" width="100">
						<template #default="scope">{{ formatDuration(scope.row.startedAt, scope.row.finishedAt) }}</template>
					</el-table-column>
					<el-table-column label="操作" width="135" fixed="right">
						<template #default="scope">
							<el-button size="small" text type="primary" v-auths="['config:deploy:detail']" @click="onOpenDetail(scope.row.id)">详情</el-button>
							<el-button
								v-if="canRollback(scope.row)"
								size="small"
								text
								type="warning"
								v-auths="['config:deploy:rollback']"
								@click="onRollback(scope.row)"
							>
								回滚
							</el-button>
						</template>
					</el-table-column>
				</el-table>

				<el-pagination
					@size-change="onHandleSizeChange"
					@current-change="onHandleCurrentChange"
					class="mt15"
					:pager-count="5"
					:page-sizes="[10, 20, 30, 50]"
					v-model:current-page="state.tableData.param.pageNum"
					background
					v-model:page-size="state.tableData.param.pageSize"
					layout="total, sizes, prev, pager, next, jumper"
					:total="state.tableData.total"
				/>
			</el-card>

			<!-- 任务详情抽屉 -->
			<el-drawer v-model="detailState.visible" :title="detailTitle" size="820px" :close-on-click-modal="false" @closed="onDrawerClosed">
				<div v-loading="detailState.loading" class="deploy-detail">
					<template v-if="detailState.data">
						<div class="detail-title-line">
							<span class="og-num detail-no">{{ detailState.data.taskNo }}</span>
							<el-tag :type="deployStatusTag(detailState.data.status)" size="small">{{ deployStatusLabel(detailState.data.status) }}</el-tag>
							<el-tag :type="deployActionTag(detailState.data.action)" size="small" effect="plain">{{ deployActionLabel(detailState.data.action) }}</el-tag>
							<span class="muted">{{ detailState.data.operatorName || '—' }} · {{ formatTime(detailState.data.createdAt) }}</span>
						</div>

						<el-descriptions :column="2" border size="small" class="mb12">
							<el-descriptions-item label="模板与版本">{{ detailState.data.templateName || '—' }} · v{{ detailState.data.templateVersionNo }}</el-descriptions-item>
							<el-descriptions-item label="配置项">{{ detailState.data.bindingId ? `#${detailState.data.bindingId}` : '临时下发' }}</el-descriptions-item>
							<el-descriptions-item label="操作人">{{ detailState.data.operatorName || '—' }}</el-descriptions-item>
							<el-descriptions-item label="关联工单">{{ detailState.data.ticketId ? `#${detailState.data.ticketId}` : '—' }}</el-descriptions-item>
							<el-descriptions-item label="开始时间">{{ formatTime(detailState.data.startedAt) }}</el-descriptions-item>
							<el-descriptions-item label="结束时间">{{ formatTime(detailState.data.finishedAt) }}</el-descriptions-item>
							<el-descriptions-item label="成功 / 失败 / 总数">
								{{ detailState.data.successHosts }} / {{ detailState.data.failHosts }} / {{ detailState.data.totalHosts }}
							</el-descriptions-item>
							<el-descriptions-item label="已发起回滚">{{ detailState.data.rollbackStarted === '1' ? '是' : '否' }}</el-descriptions-item>
							<el-descriptions-item v-if="detailState.data.action === 'rollback'" label="源任务" :span="2">
								<el-link v-if="canViewDetail && detailState.data.sourceTaskId" type="primary" :underline="false" @click="onOpenDetail(detailState.data.sourceTaskId)">
									#{{ detailState.data.sourceTaskId }}
								</el-link>
								<span v-else>{{ detailState.data.sourceTaskId ? `#${detailState.data.sourceTaskId}` : '—' }}</span>
							</el-descriptions-item>
						</el-descriptions>

						<el-alert v-if="detailState.data.error" type="error" :closable="false" show-icon class="mb10" :title="detailState.data.error" />

						<div class="section-title">变量快照（掩码）</div>
						<el-table :data="asArray<any>(detailState.data.varsSnapshot)" size="small" border style="width: 100%" class="mb12">
							<template #empty><div class="muted">无变量快照</div></template>
							<el-table-column prop="name" label="变量名" width="150" show-overflow-tooltip />
							<el-table-column label="来源" width="100">
								<template #default="scope">
									<el-tag :type="varSourceTag(scope.row.source)" size="small">{{ varSourceLabel(scope.row.source) }}</el-tag>
								</template>
							</el-table-column>
							<el-table-column label="值（掩码）" min-width="130" show-overflow-tooltip>
								<template #default="scope"><span class="mono-text">{{ scope.row.value || '—' }}</span></template>
							</el-table-column>
						</el-table>

						<el-collapse class="mb12">
							<el-collapse-item title="任务参数快照（specSnapshot）" name="spec">
								<pre class="code-pre">{{ prettyJson(detailState.data.specSnapshot) }}</pre>
							</el-collapse-item>
						</el-collapse>

						<div class="section-title">主机执行结果</div>
						<div class="muted mb8">
							预览与执行内容均为掩码；校验或重载失败的主机会自动回滚到备份文件（原文件不存在时删除新写入的文件），主机「已回滚」标记表示已恢复。
						</div>
						<el-table :data="detailState.data.hosts || []" size="small" border style="width: 100%">
							<template #empty><div class="muted">暂无主机结果</div></template>
							<el-table-column type="expand">
								<template #default="scope">
									<div class="host-expand">
										<div class="section-title">渲染内容（掩码）</div>
										<pre class="code-pre">{{ scope.row.renderedPreview || '（无预览内容）' }}</pre>
										<div class="section-title">该主机变量快照</div>
										<el-table :data="asArray<any>(scope.row.varsSnapshot)" size="small" border style="width: 100%" class="mb10">
											<template #empty><div class="muted">无变量快照</div></template>
											<el-table-column prop="name" label="变量名" width="140" show-overflow-tooltip />
											<el-table-column label="来源" width="95">
												<template #default="s2">
													<el-tag :type="varSourceTag(s2.row.source)" size="small">{{ varSourceLabel(s2.row.source) }}</el-tag>
												</template>
											</el-table-column>
											<el-table-column label="值（掩码）" min-width="120" show-overflow-tooltip>
												<template #default="s2"><span class="mono-text">{{ s2.row.value || '—' }}</span></template>
											</el-table-column>
										</el-table>
										<div class="section-title">命令步骤预览</div>
										<el-table :data="asArray<any>(scope.row.commandsPreview)" size="small" border style="width: 100%" class="mb10">
											<template #empty><div class="muted">无命令步骤</div></template>
											<el-table-column prop="step" label="步骤" width="95" />
											<el-table-column prop="title" label="说明" width="140" show-overflow-tooltip />
											<el-table-column label="命令" min-width="320">
												<template #default="s2"><span class="mono-text">{{ s2.row.command || '—' }}</span></template>
											</el-table-column>
										</el-table>
										<div class="section-title">执行输出</div>
										<pre class="code-pre">{{ scope.row.output || '（无输出）' }}</pre>
									</div>
								</template>
							</el-table-column>
							<el-table-column prop="instanceName" label="主机" min-width="120" show-overflow-tooltip />
							<el-table-column prop="instanceIp" label="IP" width="115" show-overflow-tooltip />
							<el-table-column label="状态" width="85">
								<template #default="scope">
									<el-tag :type="hostStatusTag(scope.row.status)" size="small">{{ hostStatusLabel(scope.row.status) }}</el-tag>
								</template>
							</el-table-column>
							<el-table-column label="阶段" width="70">
								<template #default="scope">{{ scope.row.stage ? hostStageLabel(scope.row.stage) : '—' }}</template>
							</el-table-column>
							<el-table-column label="凭证" width="100" show-overflow-tooltip>
								<template #default="scope">{{ scope.row.keyName || '—' }}</template>
							</el-table-column>
							<el-table-column label="耗时" width="85">
								<template #default="scope">{{ formatMillis(scope.row.durationMs) }}</template>
							</el-table-column>
							<el-table-column label="备份 / 回滚" min-width="180">
								<template #default="scope">
									<div v-if="scope.row.backupPath" class="mono-text small-text backup-path" :title="scope.row.backupPath">{{ scope.row.backupPath }}</div>
									<div v-else class="muted">无备份{{ scope.row.hadOriginal === '1' ? '（原文件存在）' : '' }}</div>
									<el-tag v-if="scope.row.rolledBack === '1'" type="success" size="small" class="mt4">已回滚</el-tag>
									<div v-if="scope.row.rollbackError" class="error-text">回滚失败：{{ scope.row.rollbackError }}</div>
								</template>
							</el-table-column>
							<el-table-column label="错误" min-width="140" show-overflow-tooltip>
								<template #default="scope"><span v-if="scope.row.error" class="error-text">{{ scope.row.error }}</span><span v-else class="muted">—</span></template>
							</el-table-column>
						</el-table>
					</template>
					<el-empty v-else-if="!detailState.loading" description="暂无任务详情" :image-size="72" />
				</div>
				<template #footer>
					<div class="detail-footer" v-if="detailState.data">
						<el-button @click="detailState.visible = false">关闭</el-button>
						<el-button
							v-if="canRollback(detailState.data)"
							type="warning"
							plain
							v-auths="['config:deploy:rollback']"
							@click="onRollback(detailState.data)"
						>
							回滚本次下发
						</el-button>
						<el-button plain type="primary" @click="loadDetail()">刷新</el-button>
					</div>
				</template>
			</el-drawer>
		</div>
	</div>
</template>

<script setup lang="ts" name="configDeployIndex">
import { computed, onBeforeUnmount, onMounted, reactive, ref } from 'vue';
import { ElMessage, dayjs } from 'element-plus';
import { useConfigApi } from '/@/api/config';
import type { ConfigDeployDetailType, RowConfigDeployTaskType } from '/@/types/views';
import {
	asArray,
	CONFIG_DEPLOY_ACTION_OPTIONS,
	CONFIG_DEPLOY_STATUS_OPTIONS,
	confirmConfigAction,
	deployActionLabel,
	deployActionTag,
	deployStatusLabel,
	deployStatusTag,
	formatDuration,
	formatMillis,
	formatShortTime,
	formatTime,
	getConfigErrorStatus,
	handleConfigActionError,
	hasConfigPerm,
	hostStageLabel,
	hostStatusLabel,
	hostStatusTag,
	prettyJson,
	varSourceLabel,
	varSourceTag,
} from '/@/views/config/components/dict';

const configApi = useConfigApi();
const dateRange = ref<[string, string] | null>(null);
const templateOptions = ref<any[]>([]);
const bindingOptions = ref<any[]>([]);

const state = reactive<ConfigDeployTableType>({
	tableData: {
		data: [],
		total: 0,
		loading: false,
		param: {
			pageNum: 1,
			pageSize: 10,
			status: '',
			action: '',
			templateId: undefined as number | undefined,
			bindingId: undefined as number | undefined,
			keyword: '',
		},
	},
});

const detailState = reactive({
	visible: false,
	loading: false,
	id: 0,
	data: null as ConfigDeployDetailType | null,
});

const canUseTemplateOptions = computed(() => hasConfigPerm('config:template:options'));
const canUseBindingList = computed(() => hasConfigPerm('config:binding:list'));
const canViewDetail = computed(() => hasConfigPerm('config:deploy:detail'));
const detailTitle = computed(() => (detailState.data?.taskNo ? `下发任务详情 ${detailState.data.taskNo}` : '下发任务详情'));

let pollTimer: ReturnType<typeof setTimeout> | null = null;

const stopPoll = () => {
	if (pollTimer) {
		clearTimeout(pollTimer);
		pollTimer = null;
	}
};

const schedulePoll = () => {
	stopPoll();
	if (!detailState.visible || !detailState.id) return;
	const status = detailState.data?.status;
	if (status === 'preview' || status === 'running') {
		pollTimer = setTimeout(async () => {
			await loadDetail(true);
			schedulePoll();
		}, 2000);
	}
};

const buildQuery = () => {
	const p = state.tableData.param;
	const query: Record<string, any> = { pageNum: p.pageNum, pageSize: p.pageSize };
	if (p.status) query.status = p.status;
	if (p.action) query.action = p.action;
	if (p.templateId) query.templateId = p.templateId;
	if (p.bindingId) query.bindingId = p.bindingId;
	if (p.keyword && p.keyword.trim()) query.keyword = p.keyword.trim();
	if (dateRange.value && dateRange.value.length === 2) {
		query.startAt = dayjs(dateRange.value[0]).startOf('day').unix();
		query.endAt = dayjs(dateRange.value[1]).endOf('day').unix();
	}
	return query;
};

const getTableData = async () => {
	state.tableData.loading = true;
	try {
		const res = await configApi.getDeployPage(buildQuery() as any);
		if (res && res.code === 200) {
			state.tableData.data = res.data || [];
			state.tableData.total = res.total || 0;
		}
	} catch (error) {
		// 拦截器已提示
	} finally {
		state.tableData.loading = false;
	}
};

const loadOptions = async () => {
	if (canUseTemplateOptions.value) {
		try {
			const res = await configApi.getTemplateOptions({});
			if (res && res.code === 200) templateOptions.value = res.data || [];
		} catch (error) {
			// 降级
		}
	}
	if (canUseBindingList.value) {
		try {
			const res = await configApi.getBindingPage({ pageNum: 1, pageSize: 200 });
			if (res && res.code === 200) bindingOptions.value = res.data || [];
		} catch (error) {
			// 降级
		}
	}
};

onMounted(async () => {
	await loadOptions();
	getTableData();
});

const onSearch = () => {
	state.tableData.param.pageNum = 1;
	getTableData();
};

const onReset = () => {
	state.tableData.param.status = '';
	state.tableData.param.action = '';
	state.tableData.param.templateId = undefined;
	state.tableData.param.bindingId = undefined;
	state.tableData.param.keyword = '';
	state.tableData.param.pageNum = 1;
	dateRange.value = null;
	getTableData();
};

const onHandleCurrentChange = (val: number) => {
	state.tableData.param.pageNum = val;
	getTableData();
};

const onHandleSizeChange = (val: number) => {
	state.tableData.param.pageSize = val;
	getTableData();
};

const loadDetail = async (silent = false) => {
	if (!detailState.id) return;
	if (!silent) detailState.loading = true;
	let failed = false;
	try {
		const res = await configApi.getDeployDetail({ id: detailState.id });
		if (res && res.code === 200) {
			detailState.data = res.data || null;
		}
	} catch (error) {
		const status = getConfigErrorStatus(error);
		if (status === 403 || status === 409) {
			failed = true;
			stopPoll();
			if (status === 403) detailState.visible = false;
			handleConfigActionError(error, () => {
				getTableData();
			});
		}
	} finally {
		if (!silent) detailState.loading = false;
	}
	if (!failed) schedulePoll();
};

const onOpenDetail = (id: number) => {
	detailState.id = id;
	detailState.data = null;
	detailState.visible = true;
	loadDetail();
};

const onDrawerClosed = () => {
	stopPoll();
	detailState.id = 0;
	detailState.data = null;
	getTableData();
};

const canRollback = (row: { action?: string; status?: string; rollbackStarted?: string }) => {
	return row.action === 'deploy' && ['success', 'partial_fail'].includes(String(row.status)) && row.rollbackStarted !== '1';
};

const onRollback = async (row: RowConfigDeployTaskType | ConfigDeployDetailType) => {
	const successCount = (row as any).successHosts || 0;
	const message = `将把本次成功的 ${successCount} 台主机恢复到下发前的备份文件并执行重载；原文件不存在的将删除新写入的文件。每任务仅可回滚一次，确认继续？`;
	if (!(await confirmConfigAction(message, '回滚配置下发'))) return;
	try {
		const res = await configApi.rollbackDeploy({ taskId: row.id });
		if (res && res.code === 200 && res.data?.rollbackTaskId) {
			ElMessage.success('已创建回滚任务，正在执行');
			getTableData();
			onOpenDetail(res.data.rollbackTaskId);
		} else if (res && res.msg) {
			ElMessage.error(res.msg);
		}
	} catch (error) {
		handleConfigActionError(error, getTableData);
	}
};

onBeforeUnmount(() => {
	stopPoll();
});
</script>

<style scoped lang="scss">
.layout-padding-view {
	overflow-y: auto;
}

.config-page {
	> * {
		flex-shrink: 0;
		min-height: max-content;
	}
}

.cell-sub {
	margin-top: 4px;
	font-size: 12px;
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

.section-title {
	font-size: 13px;
	font-weight: 600;
	color: var(--el-text-color-primary);
	margin: 12px 0 8px;
}

.detail-no {
	font-size: 13px;
	color: var(--el-text-color-secondary);
}

.detail-title-line {
	display: flex;
	align-items: center;
	flex-wrap: wrap;
	gap: 8px;
	margin-bottom: 12px;
}

.mb8 {
	margin-bottom: 8px;
}

.mb10 {
	margin-bottom: 10px;
}

.mb12 {
	margin-bottom: 12px;
}

.mt4 {
	margin-top: 4px;
}

.small-text {
	font-size: 11px;
	line-height: 1.5;
	word-break: break-all;
}

.backup-path {
	max-height: 36px;
	overflow: hidden;
}

.error-text {
	font-size: 12px;
	line-height: 1.6;
	color: var(--og-negative, var(--el-color-danger));
	word-break: break-word;
}

.code-pre {
	margin: 0 0 10px;
	padding: 10px 12px;
	font-family: var(--og-font-mono, Consolas, monospace);
	font-size: 12px;
	line-height: 1.7;
	white-space: pre;
	overflow: auto;
	max-height: 280px;
	background: var(--el-fill-color-lighter);
	border-radius: 6px;
}

.host-expand {
	padding: 4px 8px 8px;
}

.detail-footer {
	display: flex;
	justify-content: flex-end;
	gap: 8px;
}
</style>
