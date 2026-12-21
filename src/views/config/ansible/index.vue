<template>
	<div class="layout-padding">
		<div class="layout-padding-view layout-padding-auto config-page">
			<el-card shadow="hover">
				<div class="env-bar">
					<template v-if="status">
						<el-alert
							v-if="!status.available"
							type="warning"
							:closable="false"
							show-icon
							class="env-alert"
							:title="status.message || '当前 Ops-Go 服务器未安装 ansible-playbook（控制节点依赖）。请安装 ansible-core 或设置环境变量 ANSIBLE_PLAYBOOK_BIN 指向可执行文件；目标机无需安装 Ansible。'"
						/>
						<div v-else class="env-ok">
							<span class="env-label">Ansible 可用</span>
							<span class="mono-text">{{ status.version || '版本未知' }}</span>
							<span class="mono-text env-path">{{ status.binaryPath || '—' }}</span>
						</div>
					</template>
					<span v-else-if="statusLoading" class="muted">正在检测 Ansible 环境</span>
					<span v-else class="muted">Ansible 环境状态未获取（需要环境状态查询权限）</span>
					<el-link type="primary" :underline="false" class="ml10" @click="goTaskExecution">前往任务编排</el-link>
				</div>

				<el-tabs v-model="activeTab">
					<el-tab-pane label="Playbook" name="playbook">
						<div class="app-search mb15">
							<el-input v-model="playbookState.tableData.param.keyword" size="default" placeholder="名称 / 说明" style="max-width: 170px" clearable @keyup.enter="onPlaybookSearch" />
							<el-select v-model="playbookState.tableData.param.enabled" size="default" placeholder="启用状态" style="max-width: 120px; margin-left: 10px" clearable>
								<el-option label="启用" value="1" />
								<el-option label="停用" value="0" />
							</el-select>
							<el-button size="default" plain type="primary" class="ml10" @click="onPlaybookSearch">
								<el-icon><ele-Search /></el-icon>
								查询
							</el-button>
							<el-button size="default" plain type="info" class="ml10" @click="onPlaybookReset">
								<el-icon><ele-Refresh /></el-icon>
								重置
							</el-button>
							<el-button size="default" plain type="success" class="ml10" v-auths="['config:ansible:add']" @click="onOpenCreatePlaybook">
								<el-icon><ele-FolderAdd /></el-icon>
								新增 Playbook
							</el-button>
						</div>

						<el-table :data="playbookState.tableData.data" v-loading="playbookState.tableData.loading" style="width: 100%">
							<template #empty>
								<el-empty :image-size="72" description="暂无 Playbook">
									<div class="empty-desc">Ansible Playbook 保存并发布后可在目标主机执行；未安装 Ansible 时仍可编辑与查看版本。</div>
									<el-button v-auths="['config:ansible:add']" type="primary" plain @click="onOpenCreatePlaybook">新增 Playbook</el-button>
								</el-empty>
							</template>
							<el-table-column prop="name" label="名称" min-width="150" show-overflow-tooltip />
							<el-table-column label="说明" min-width="170" show-overflow-tooltip>
								<template #default="scope">{{ scope.row.description || '—' }}</template>
							</el-table-column>
							<el-table-column label="当前发布版本" width="125">
								<template #default="scope">
									<el-tag v-if="scope.row.publishedVersionId" type="success" size="small" effect="plain">v{{ scope.row.publishedVersionNo }}</el-tag>
									<el-tooltip v-else content="尚未发布版本，发布后才能执行" placement="top">
										<el-tag type="info" size="small">未发布</el-tag>
									</el-tooltip>
								</template>
							</el-table-column>
							<el-table-column label="启用" width="80">
								<template #default="scope">
									<el-switch
										v-model="scope.row.enabled"
										inline-prompt
										active-text="启"
										active-value="1"
										inactive-text="禁"
										inactive-value="0"
										v-auths="['config:ansible:edit']"
										@click="onTogglePlaybook(scope.row)"
									/>
								</template>
							</el-table-column>
							<el-table-column label="更新时间" width="145">
								<template #default="scope">{{ formatShortTime(scope.row.updatedAt) }}</template>
							</el-table-column>
							<el-table-column label="操作" width="300" fixed="right">
								<template #default="scope">
									<el-button size="small" text type="primary" v-auths="['config:ansible:edit']" @click="onOpenEditMeta(scope.row)">编辑信息</el-button>
									<el-button size="small" text type="primary" v-auths="['config:ansible:detail']" @click="onOpenEditor(scope.row)">版本与编辑</el-button>
									<el-tooltip :disabled="canExecutePlaybook(scope.row)" :content="executeDisabledReason(scope.row)" placement="top">
										<span>
											<el-button
												size="small"
												text
												type="success"
												v-auths="['config:ansible:preview']"
												:disabled="!canExecutePlaybook(scope.row)"
												@click="onOpenExecute(scope.row)"
											>
												执行
											</el-button>
										</span>
									</el-tooltip>
									<el-button size="small" text type="danger" v-auths="['config:ansible:delete']" @click="onRowDelPlaybook(scope.row)">删除</el-button>
								</template>
							</el-table-column>
						</el-table>

						<el-pagination
							@size-change="onPlaybookSizeChange"
							@current-change="onPlaybookCurrentChange"
							class="mt15"
							:pager-count="5"
							:page-sizes="[10, 20, 30]"
							v-model:current-page="playbookState.tableData.param.pageNum"
							background
							v-model:page-size="playbookState.tableData.param.pageSize"
							layout="total, sizes, prev, pager, next, jumper"
							:total="playbookState.tableData.total"
						/>
					</el-tab-pane>

					<el-tab-pane label="执行记录" name="runs">
						<div class="app-search mb15">
							<el-select v-model="runState.tableData.param.status" size="default" placeholder="状态" style="max-width: 120px" clearable>
								<el-option v-for="item in CONFIG_ANSIBLE_RUN_STATUS_OPTIONS" :key="item.value" :label="item.label" :value="item.value" />
							</el-select>
							<el-select v-model="runState.tableData.param.playbookId" size="default" placeholder="Playbook" style="max-width: 170px; margin-left: 10px" clearable filterable>
								<el-option v-for="item in playbookOptions" :key="item.id" :label="item.name" :value="item.id" />
							</el-select>
							<el-select v-model="runState.tableData.param.checkMode" size="default" placeholder="执行模式" style="max-width: 125px; margin-left: 10px" clearable>
								<el-option label="Check 模式" value="1" />
								<el-option label="正常执行" value="0" />
							</el-select>
							<el-input
								v-model="runState.tableData.param.keyword"
								size="default"
								placeholder="执行号 / Playbook 名"
								style="max-width: 180px; margin-left: 10px"
								clearable
								@keyup.enter="onRunSearch"
							/>
							<el-date-picker
								v-model="runDateRange"
								type="daterange"
								range-separator="至"
								start-placeholder="开始日期"
								end-placeholder="结束日期"
								value-format="YYYY-MM-DD"
								style="width: 250px; margin-left: 10px"
							/>
							<el-button size="default" plain type="primary" class="ml10" @click="onRunSearch">
								<el-icon><ele-Search /></el-icon>
								查询
							</el-button>
							<el-button size="default" plain type="info" class="ml10" @click="onRunReset">
								<el-icon><ele-Refresh /></el-icon>
								重置
							</el-button>
						</div>

						<el-table :data="runState.tableData.data" v-loading="runState.tableData.loading" style="width: 100%">
							<template #empty>
								<el-empty :image-size="72" description="暂无执行记录" />
							</template>
							<el-table-column label="执行号" width="170">
								<template #default="scope">
									<el-link v-if="canViewRunDetail" type="primary" :underline="false" class="og-num" @click="onOpenRunDetail(scope.row.id)">{{ scope.row.runNo }}</el-link>
									<span v-else class="og-num">{{ scope.row.runNo }}</span>
								</template>
							</el-table-column>
							<el-table-column label="Playbook 与版本" min-width="170" show-overflow-tooltip>
								<template #default="scope">{{ scope.row.playbookName || '—' }} · v{{ scope.row.versionNo }}</template>
							</el-table-column>
							<el-table-column label="模式" width="100">
								<template #default="scope">
									<el-tag v-if="scope.row.checkMode === '1'" type="warning" size="small" effect="plain">Check 模式</el-tag>
									<el-tag v-else type="info" size="small" effect="plain">正常执行</el-tag>
								</template>
							</el-table-column>
							<el-table-column prop="targetCount" label="目标数" width="80" />
							<el-table-column label="状态" width="90">
								<template #default="scope">
									<el-tag :type="ansibleRunStatusTag(scope.row.status)" size="small">{{ ansibleRunStatusLabel(scope.row.status) }}</el-tag>
								</template>
							</el-table-column>
							<el-table-column prop="exitCode" label="退出码" width="80" />
							<el-table-column prop="operatorName" label="操作人" width="100" show-overflow-tooltip />
							<el-table-column label="耗时" width="100">
								<template #default="scope">{{ formatDuration(scope.row.startedAt, scope.row.finishedAt) }}</template>
							</el-table-column>
							<el-table-column label="创建时间" width="145">
								<template #default="scope">{{ formatShortTime(scope.row.createdAt) }}</template>
							</el-table-column>
							<el-table-column label="操作" width="150" fixed="right">
								<template #default="scope">
									<el-button size="small" text type="primary" v-auths="['config:ansible:run-detail']" @click="onOpenRunDetail(scope.row.id)">详情</el-button>
									<el-button
										v-if="['pending', 'running'].includes(scope.row.status)"
										size="small"
										text
										type="danger"
										v-auths="['config:ansible:cancel']"
										@click="onCancelRun(scope.row)"
									>
										取消
									</el-button>
								</template>
							</el-table-column>
						</el-table>

						<el-pagination
							@size-change="onRunSizeChange"
							@current-change="onRunCurrentChange"
							class="mt15"
							:pager-count="5"
							:page-sizes="[10, 20, 30, 50]"
							v-model:current-page="runState.tableData.param.pageNum"
							background
							v-model:page-size="runState.tableData.param.pageSize"
							layout="total, sizes, prev, pager, next, jumper"
							:total="runState.tableData.total"
						/>
					</el-tab-pane>
				</el-tabs>
			</el-card>

			<PlaybookEditor ref="playbookEditorRef" @refresh="onPlaybookRefresh" />
			<AnsibleExecuteDialog ref="executeDialogRef" :available="!!status?.available" :status-message="status?.message || ''" @executed="onExecuted" @refresh="refreshCurrentTab" />

			<!-- 编辑 Playbook 信息 -->
			<el-dialog v-model="meta.visible" title="编辑 Playbook 信息" width="560px" :close-on-click-modal="false">
				<el-form :model="meta.form" label-width="90px">
					<el-form-item label="名称" required>
						<el-input v-model="meta.form.name" maxlength="64" placeholder="请输入 Playbook 名称" />
					</el-form-item>
					<el-form-item label="描述">
						<el-input v-model="meta.form.description" type="textarea" :rows="3" maxlength="500" placeholder="用途说明（可选）" />
					</el-form-item>
					<el-form-item label="启用状态">
						<el-switch v-model="meta.form.enabled" active-value="1" inactive-value="0" inline-prompt active-text="启" inactive-text="禁" />
					</el-form-item>
				</el-form>
				<template #footer>
					<el-button @click="meta.visible = false">取消</el-button>
					<el-button type="primary" :loading="meta.saving" @click="onSaveMeta">保存</el-button>
				</template>
			</el-dialog>

			<!-- 执行详情抽屉 -->
			<el-drawer v-model="runDetail.visible" :title="runDetailTitle" size="820px" :close-on-click-modal="false" @closed="onRunDrawerClosed">
				<div v-loading="runDetail.loading" class="run-detail">
					<template v-if="runDetail.data">
						<div class="detail-title-line">
							<span class="og-num detail-no">{{ runDetail.data.runNo }}</span>
							<el-tag :type="ansibleRunStatusTag(runDetail.data.status)" size="small">{{ ansibleRunStatusLabel(runDetail.data.status) }}</el-tag>
							<el-tag v-if="runDetail.data.checkMode === '1'" type="warning" size="small" effect="plain">Check 模式</el-tag>
							<span class="muted">{{ runDetail.data.operatorName || '—' }} · {{ formatTime(runDetail.data.createdAt) }}</span>
						</div>

						<el-descriptions :column="2" border size="small" class="mb12">
							<el-descriptions-item label="Playbook 与版本">{{ runDetail.data.playbookName || '—' }} · v{{ runDetail.data.versionNo }}</el-descriptions-item>
							<el-descriptions-item label="目标数">{{ runDetail.data.targetCount || 0 }}</el-descriptions-item>
							<el-descriptions-item label="执行模式">{{ runDetail.data.checkMode === '1' ? 'Check 模式（dry-run）' : '正常执行' }}</el-descriptions-item>
							<el-descriptions-item label="退出码">{{ runDetail.data.exitCode }}</el-descriptions-item>
							<el-descriptions-item label="变量集">{{ runDetail.data.varSetId ? `#${runDetail.data.varSetId}` : '—' }}</el-descriptions-item>
							<el-descriptions-item label="超时">{{ runDetail.data.timeout }} 秒</el-descriptions-item>
							<el-descriptions-item label="开始时间">{{ formatTime(runDetail.data.startedAt) }}</el-descriptions-item>
							<el-descriptions-item label="结束时间">{{ formatTime(runDetail.data.finishedAt) }}</el-descriptions-item>
							<el-descriptions-item label="关联工单">{{ runDetail.data.ticketId ? `#${runDetail.data.ticketId}` : '—' }}</el-descriptions-item>
							<el-descriptions-item label="操作人">{{ runDetail.data.operatorName || '—' }}</el-descriptions-item>
						</el-descriptions>

						<el-alert v-if="runDetail.data.error" type="error" :closable="false" show-icon class="mb10" :title="runDetail.data.error" />
						<el-alert
							v-if="pythonHint"
							type="warning"
							:closable="false"
							show-icon
							class="mb10"
							title="目标机可能缺少 Python 3；可改用 raw 模块或到「任务编排」用 Shell 脚本执行"
						/>

						<div class="section-title">目标清单</div>
						<el-table :data="runDetail.data.targetSummary || []" size="small" border style="width: 100%" class="mb10">
							<template #empty><div class="muted">无目标信息</div></template>
							<el-table-column label="类型" width="80">
								<template #default="scope">{{ targetTypeLabel(scope.row.type) }}</template>
							</el-table-column>
							<el-table-column prop="name" label="名称" min-width="140" show-overflow-tooltip />
							<el-table-column prop="ip" label="IP" width="130" show-overflow-tooltip />
						</el-table>

						<div class="section-title">变量快照（掩码）</div>
						<el-table :data="asArray<any>(runDetail.data.varsSnapshot)" size="small" border style="width: 100%" class="mb10">
							<template #empty><div class="muted">无变量快照</div></template>
							<el-table-column prop="name" label="变量名" width="150" show-overflow-tooltip />
							<el-table-column label="来源" width="100">
								<template #default="scope">
									<el-tag :type="varSourceTag(scope.row.source)" size="small">{{ varSourceLabel(scope.row.source) }}</el-tag>
								</template>
							</el-table-column>
							<el-table-column label="值（掩码）" min-width="140" show-overflow-tooltip>
								<template #default="scope"><span class="mono-text">{{ scope.row.value || '—' }}</span></template>
							</el-table-column>
							<el-table-column label="敏感" width="70">
								<template #default="scope">
									<el-tag v-if="scope.row.sensitive" type="warning" size="small" effect="plain">敏感</el-tag>
									<span v-else class="muted">—</span>
								</template>
							</el-table-column>
						</el-table>

						<div class="section-title">PLAY RECAP 摘要</div>
						<el-table :data="hostSummaryRows" size="small" border style="width: 100%" class="mb10">
							<template #empty><div class="muted">未解析到 PLAY RECAP 摘要</div></template>
							<el-table-column prop="host" label="主机" min-width="150" show-overflow-tooltip />
							<el-table-column prop="ok" label="ok" width="70" />
							<el-table-column prop="changed" label="changed" width="90" />
							<el-table-column prop="unreachable" label="unreachable" width="110" />
							<el-table-column prop="failed" label="failed" width="80" />
							<el-table-column prop="skipped" label="skipped" width="90" />
						</el-table>

						<div class="section-title">执行输出</div>
						<el-alert
							v-if="runDetail.data.outputTruncated === '1'"
							type="warning"
							:closable="false"
							show-icon
							class="mb10"
							title="输出超过 256KB 已截断，仅展示已记录部分"
						/>
						<pre class="code-pre output-pre">{{ runDetail.data.output || '（暂无输出）' }}</pre>
					</template>
					<el-empty v-else-if="!runDetail.loading" description="暂无执行详情" :image-size="72" />
				</div>
				<template #footer>
					<div class="detail-footer" v-if="runDetail.data">
						<el-button @click="runDetail.visible = false">关闭</el-button>
						<el-button
							v-if="['pending', 'running'].includes(runDetail.data.status)"
							type="danger"
							plain
							v-auths="['config:ansible:cancel']"
							@click="onCancelRun(runDetail.data)"
						>
							取消执行
						</el-button>
						<el-button plain type="primary" @click="loadRunDetail()">刷新</el-button>
					</div>
				</template>
			</el-drawer>
		</div>
	</div>
</template>

<script setup lang="ts" name="configAnsibleIndex">
import { computed, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue';
import { ElMessage, dayjs } from 'element-plus';
import { useRouter } from 'vue-router';
import { useConfigApi } from '/@/api/config';
import type {
	AnsibleRunDetailType,
	ConfigAnsibleStatusType,
	RowAnsiblePlaybookType,
} from '/@/types/views';
import {
	ansibleRunStatusLabel,
	ansibleRunStatusTag,
	asArray,
	CONFIG_ANSIBLE_RUN_STATUS_OPTIONS,
	confirmConfigAction,
	formatDuration,
	formatShortTime,
	formatTime,
	getConfigErrorStatus,
	handleConfigActionError,
	hasConfigPerm,
	targetTypeLabel,
	varSourceLabel,
	varSourceTag,
} from '/@/views/config/components/dict';
import PlaybookEditor from '/@/views/config/ansible/components/PlaybookEditor.vue';
import AnsibleExecuteDialog from '/@/views/config/ansible/components/AnsibleExecuteDialog.vue';

const router = useRouter();
const configApi = useConfigApi();
const playbookEditorRef = ref();
const executeDialogRef = ref();

const status = ref<ConfigAnsibleStatusType | null>(null);
const statusLoading = ref(false);
const activeTab = ref<'playbook' | 'runs'>('playbook');
const playbookOptions = ref<RowAnsiblePlaybookType[]>([]);
const runDateRange = ref<[string, string] | null>(null);

const playbookState = reactive<ConfigAnsibleTableType>({
	tableData: {
		data: [],
		total: 0,
		loading: false,
		param: {
			pageNum: 1,
			pageSize: 10,
			keyword: '',
			enabled: '',
		},
	},
});

const runState = reactive<ConfigAnsibleRunTableType>({
	tableData: {
		data: [],
		total: 0,
		loading: false,
		param: {
			pageNum: 1,
			pageSize: 10,
			status: '',
			playbookId: undefined as number | undefined,
			checkMode: '',
			keyword: '',
		},
	},
});

const meta = reactive({
	visible: false,
	saving: false,
	form: { id: 0, name: '', description: '', enabled: '1' },
});

const runDetail = reactive({
	visible: false,
	loading: false,
	id: 0,
	data: null as AnsibleRunDetailType | null,
});

const canViewRunDetail = computed(() => hasConfigPerm('config:ansible:run-detail'));
const runDetailTitle = computed(() => (runDetail.data?.runNo ? `执行详情 ${runDetail.data.runNo}` : 'Ansible 执行详情'));
const hostSummaryRows = computed(() => asArray<any>(runDetail.data?.hostSummary));
const pythonHint = computed(() => /MODULE FAILURE|python|No such file or directory/i.test(runDetail.data?.output || ''));

let pollTimer: ReturnType<typeof setTimeout> | null = null;

const stopPoll = () => {
	if (pollTimer) {
		clearTimeout(pollTimer);
		pollTimer = null;
	}
};

const schedulePoll = () => {
	stopPoll();
	if (!runDetail.visible || !runDetail.id) return;
	const runStatus = runDetail.data?.status;
	if (runStatus === 'pending' || runStatus === 'running') {
		pollTimer = setTimeout(async () => {
			await loadRunDetail(true);
			schedulePoll();
		}, 2000);
	}
};

const loadStatus = async () => {
	if (!hasConfigPerm('config:ansible:status')) return;
	statusLoading.value = true;
	try {
		const res = await configApi.getAnsibleStatus({});
		if (res && res.code === 200) status.value = res.data || null;
	} catch (error) {
		// 降级为状态未知
	} finally {
		statusLoading.value = false;
	}
};

const goTaskExecution = () => {
	router.push('/taskOrchestration/taskExecution');
};

// --- Playbook ---
const buildPlaybookQuery = () => {
	const p = playbookState.tableData.param;
	const query: Record<string, any> = { pageNum: p.pageNum, pageSize: p.pageSize };
	if (p.keyword && String(p.keyword).trim()) query.keyword = String(p.keyword).trim();
	if (p.enabled) query.enabled = p.enabled;
	return query;
};

const getPlaybookData = async () => {
	playbookState.tableData.loading = true;
	try {
		const res = await configApi.getAnsiblePage(buildPlaybookQuery() as any);
		if (res && res.code === 200) {
			playbookState.tableData.data = res.data || [];
			playbookState.tableData.total = res.total || 0;
		}
	} catch (error) {
		// 拦截器已提示
	} finally {
		playbookState.tableData.loading = false;
	}
};

const loadPlaybookOptions = async () => {
	try {
		const res = await configApi.getAnsiblePage({ pageNum: 1, pageSize: 200 });
		if (res && res.code === 200) playbookOptions.value = res.data || [];
	} catch (error) {
		// 降级为空
	}
};

const onPlaybookSearch = () => {
	playbookState.tableData.param.pageNum = 1;
	getPlaybookData();
};

const onPlaybookReset = () => {
	playbookState.tableData.param.keyword = '';
	playbookState.tableData.param.enabled = '';
	playbookState.tableData.param.pageNum = 1;
	getPlaybookData();
};

const onPlaybookCurrentChange = (val: number) => {
	playbookState.tableData.param.pageNum = val;
	getPlaybookData();
};

const onPlaybookSizeChange = (val: number) => {
	playbookState.tableData.param.pageSize = val;
	getPlaybookData();
};

const onPlaybookRefresh = () => {
	getPlaybookData();
	loadPlaybookOptions();
};

const canExecutePlaybook = (row: RowAnsiblePlaybookType) => {
	return !!status.value?.available && !!row.publishedVersionId;
};

const executeDisabledReason = (row: RowAnsiblePlaybookType) => {
	if (!status.value) return 'Ansible 环境状态未获取，无法执行';
	if (!status.value.available) return status.value.message || '当前 Ops-Go 服务器未安装 ansible-playbook，无法执行';
	if (!row.publishedVersionId) return '尚未发布版本，请先发布后再执行';
	return '';
};

const onOpenCreatePlaybook = () => {
	playbookEditorRef.value?.open(null);
};

const onOpenEditor = (row: RowAnsiblePlaybookType) => {
	playbookEditorRef.value?.open(row);
};

const onOpenExecute = (row: RowAnsiblePlaybookType) => {
	executeDialogRef.value?.open(row);
};

const onOpenEditMeta = (row: RowAnsiblePlaybookType) => {
	meta.form = {
		id: row.id,
		name: row.name,
		description: row.description || '',
		enabled: row.enabled === '0' ? '0' : '1',
	};
	meta.visible = true;
};

const onSaveMeta = async () => {
	if (meta.saving) return;
	if (!meta.form.name.trim()) {
		ElMessage.warning('请输入 Playbook 名称');
		return;
	}
	meta.saving = true;
	try {
		const res = await configApi.editAnsible({
			id: meta.form.id,
			name: meta.form.name.trim(),
			description: meta.form.description,
			enabled: meta.form.enabled,
		});
		if (res && res.code === 200) {
			ElMessage.success('保存成功');
			meta.visible = false;
			onPlaybookRefresh();
		} else if (res && res.msg) {
			ElMessage.error(res.msg);
		}
	} catch (error) {
		handleConfigActionError(error, onPlaybookRefresh);
	} finally {
		meta.saving = false;
	}
};

const onTogglePlaybook = async (row: RowAnsiblePlaybookType) => {
	try {
		const res = await configApi.editAnsible({
			id: row.id,
			name: row.name,
			description: row.description || '',
			enabled: row.enabled,
		});
		if (res && res.code === 200) {
			ElMessage.success('修改成功');
			onPlaybookRefresh();
		}
	} catch (error) {
		handleConfigActionError(error, onPlaybookRefresh);
		onPlaybookRefresh();
	}
};

const onRowDelPlaybook = (row: RowAnsiblePlaybookType) => {
	confirmConfigAction(`此操作将删除 Playbook「${row.name}」，存在排队或执行中的记录时无法删除，是否继续？`, '删除 Playbook').then(async (ok) => {
		if (!ok) return;
		try {
			const res = await configApi.deleteAnsible({ id: row.id });
			if (res && res.code === 200) {
				ElMessage.success('删除成功');
				onPlaybookRefresh();
			}
		} catch (error) {
			handleConfigActionError(error, onPlaybookRefresh);
		}
	});
};

// --- 执行记录 ---
const buildRunQuery = () => {
	const p = runState.tableData.param;
	const query: Record<string, any> = { pageNum: p.pageNum, pageSize: p.pageSize };
	if (p.status) query.status = p.status;
	if (p.playbookId) query.playbookId = p.playbookId;
	if (p.checkMode !== '' && p.checkMode !== undefined && p.checkMode !== null) query.checkMode = p.checkMode;
	if (p.keyword && String(p.keyword).trim()) query.keyword = String(p.keyword).trim();
	if (runDateRange.value && runDateRange.value.length === 2) {
		query.startAt = dayjs(runDateRange.value[0]).startOf('day').unix();
		query.endAt = dayjs(runDateRange.value[1]).endOf('day').unix();
	}
	return query;
};

const getRunData = async () => {
	runState.tableData.loading = true;
	try {
		const res = await configApi.getAnsibleRunPage(buildRunQuery() as any);
		if (res && res.code === 200) {
			runState.tableData.data = res.data || [];
			runState.tableData.total = res.total || 0;
		}
	} catch (error) {
		// 拦截器已提示
	} finally {
		runState.tableData.loading = false;
	}
};

const onRunSearch = () => {
	runState.tableData.param.pageNum = 1;
	getRunData();
};

const onRunReset = () => {
	runState.tableData.param.status = '';
	runState.tableData.param.playbookId = undefined;
	runState.tableData.param.checkMode = '';
	runState.tableData.param.keyword = '';
	runState.tableData.param.pageNum = 1;
	runDateRange.value = null;
	getRunData();
};

const onRunCurrentChange = (val: number) => {
	runState.tableData.param.pageNum = val;
	getRunData();
};

const onRunSizeChange = (val: number) => {
	runState.tableData.param.pageSize = val;
	getRunData();
};

const refreshCurrentTab = () => {
	if (activeTab.value === 'runs') getRunData();
	else onPlaybookRefresh();
};

watch(activeTab, (tab) => {
	if (tab === 'runs') {
		getRunData();
		loadPlaybookOptions();
	} else {
		getPlaybookData();
	}
});

const loadRunDetail = async (silent = false) => {
	if (!runDetail.id) return;
	if (!silent) runDetail.loading = true;
	let failed = false;
	try {
		const res = await configApi.getAnsibleRunDetail({ id: runDetail.id });
		if (res && res.code === 200) runDetail.data = res.data || null;
	} catch (error) {
		const status = getConfigErrorStatus(error);
		if (status === 403 || status === 409) {
			failed = true;
			stopPoll();
			if (status === 403) runDetail.visible = false;
			handleConfigActionError(error, () => {
				getRunData();
			});
		}
	} finally {
		if (!silent) runDetail.loading = false;
	}
	if (!failed) schedulePoll();
};

const onOpenRunDetail = (id: number) => {
	runDetail.id = id;
	runDetail.data = null;
	runDetail.visible = true;
	loadRunDetail();
};

const onRunDrawerClosed = () => {
	stopPoll();
	runDetail.id = 0;
	runDetail.data = null;
	if (activeTab.value === 'runs') getRunData();
};

const onExecuted = (runId: number) => {
	activeTab.value = 'runs';
	getRunData();
	loadPlaybookOptions();
	if (runId) onOpenRunDetail(runId);
};

const onCancelRun = async (row: { id: number }) => {
	if (!(await confirmConfigAction('确认取消该 Ansible 执行？将终止运行中的进程组，已产生的输出会被保留。', '取消执行'))) return;
	try {
		const res = await configApi.cancelAnsibleRun({ id: row.id });
		if (res && res.code === 200) {
			ElMessage.success('已请求取消');
			getRunData();
			if (runDetail.visible && runDetail.id === row.id) await loadRunDetail(true);
		} else if (res && res.msg) {
			ElMessage.error(res.msg);
		}
	} catch (error) {
		handleConfigActionError(error, () => {
			getRunData();
			if (runDetail.visible) loadRunDetail(true);
		});
	}
};

onMounted(async () => {
	loadStatus();
	await Promise.all([getPlaybookData(), loadPlaybookOptions()]);
});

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

.env-bar {
	display: flex;
	align-items: center;
	gap: 10px;
	margin-bottom: 12px;
	min-height: 32px;
}

.env-alert {
	flex: 1;
}

.env-ok {
	display: flex;
	align-items: center;
	flex-wrap: wrap;
	gap: 10px;
	font-size: 12px;
	color: var(--el-text-color-secondary);
}

.env-label {
	font-size: 12px;
	font-weight: 600;
	color: var(--og-positive, var(--el-color-success));
}

.env-path {
	color: var(--el-text-color-secondary);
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

.empty-desc {
	max-width: 440px;
	margin: 0 auto 12px;
	font-size: 12px;
	line-height: 1.7;
	color: var(--el-text-color-secondary);
	text-align: center;
}

.detail-title-line {
	display: flex;
	align-items: center;
	flex-wrap: wrap;
	gap: 8px;
	margin-bottom: 12px;
}

.detail-no {
	font-size: 13px;
	color: var(--el-text-color-secondary);
}

.section-title {
	font-size: 13px;
	font-weight: 600;
	color: var(--el-text-color-primary);
	margin: 12px 0 8px;
}

.mb10 {
	margin-bottom: 10px;
}

.mb12 {
	margin-bottom: 12px;
}

.output-pre {
	margin: 0;
	padding: 12px;
	font-family: var(--og-font-mono, Consolas, monospace);
	font-size: 12px;
	line-height: 1.7;
	white-space: pre;
	overflow: auto;
	max-height: 460px;
	background: var(--el-fill-color-lighter);
	border-radius: 8px;
	color: var(--el-text-color-regular);
}

.detail-footer {
	display: flex;
	justify-content: flex-end;
	gap: 8px;
}
</style>
