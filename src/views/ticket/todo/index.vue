<template>
	<div class="layout-padding">
		<div class="layout-padding-view layout-padding-auto ticket-page">
			<el-card shadow="hover">
				<el-tabs v-model="activeTab">
					<el-tab-pane label="待我审批" name="todo">
						<div class="app-search mb15">
							<el-select v-if="canUseTypeOptions" v-model="state.todo.param.typeId" size="default" placeholder="工单类型" style="max-width: 150px" clearable>
								<el-option v-for="item in typeOptions" :key="item.id" :label="item.name" :value="item.id" />
							</el-select>
							<el-select v-model="state.todo.param.priority" size="default" placeholder="优先级" style="max-width: 110px; margin-left: 10px" clearable>
								<el-option v-for="item in TICKET_PRIORITY_OPTIONS" :key="item.value" :label="item.label" :value="item.value" />
							</el-select>
							<el-input
								v-model="state.todo.param.keyword"
								size="default"
								placeholder="工单号 / 标题"
								style="max-width: 180px; margin-left: 10px"
								clearable
								@keyup.enter="onTodoSearch"
							/>
							<el-button size="default" plain type="primary" class="ml10" @click="onTodoSearch">
								<el-icon><ele-Search /></el-icon>
								查询
							</el-button>
							<el-button size="default" plain type="info" class="ml10" @click="onTodoReset">
								<el-icon><ele-Refresh /></el-icon>
								重置
							</el-button>
						</div>

						<el-table :data="state.todo.data" v-loading="state.todo.loading" style="width: 100%">
							<template #empty>
								<el-empty :image-size="72" description="暂无待我审批的工单" />
							</template>
							<el-table-column label="工单号" width="175">
								<template #default="scope"><span class="og-num ticket-no">{{ scope.row.ticketNo }}</span></template>
							</el-table-column>
							<el-table-column label="标题" min-width="200" show-overflow-tooltip>
								<template #default="scope">
									<el-link v-if="canViewDetail" type="primary" :underline="false" @click="onView(scope.row)">{{ scope.row.title }}</el-link>
									<span v-else>{{ scope.row.title }}</span>
								</template>
							</el-table-column>
							<el-table-column prop="typeName" label="类型" width="110" show-overflow-tooltip />
							<el-table-column prop="applicantName" label="申请人" width="110" show-overflow-tooltip />
							<el-table-column label="状态" width="90">
								<template #default="scope">
									<el-tag :type="statusTag(scope.row.status)" size="small">{{ statusLabel(scope.row.status) }}</el-tag>
								</template>
							</el-table-column>
							<el-table-column label="当前节点" width="150" show-overflow-tooltip>
								<template #default="scope">{{ currentNodeText(scope.row) }}</template>
							</el-table-column>
							<el-table-column label="提交时间" width="150">
								<template #default="scope">{{ formatShortTime(scope.row.submittedAt) }}</template>
							</el-table-column>
							<el-table-column label="SLA 截止" width="150">
								<template #default="scope">
									<div>{{ scope.row.dueAt ? formatShortTime(scope.row.dueAt) : '不限' }}</div>
									<el-tag v-if="scope.row.overdue" type="danger" size="small" class="sla-tag">已超时</el-tag>
									<el-tag v-else-if="scope.row.overdueCompleted" type="warning" size="small" class="sla-tag">超时完成</el-tag>
								</template>
							</el-table-column>
							<el-table-column label="操作" width="200" fixed="right">
								<template #default="scope">
									<el-button
										v-if="['pending', 'approving'].includes(scope.row.status)"
										size="small"
										text
										type="success"
										v-auths="['ticket:approve']"
										@click="onOpenApprove('approve', scope.row)"
									>
										同意
									</el-button>
									<el-button
										v-if="['pending', 'approving'].includes(scope.row.status)"
										size="small"
										text
										type="danger"
										v-auths="['ticket:reject']"
										@click="onOpenApprove('reject', scope.row)"
									>
										驳回
									</el-button>
									<el-button size="small" text type="primary" v-auths="['ticket:detail']" @click="onView(scope.row)">详情</el-button>
								</template>
							</el-table-column>
						</el-table>

						<el-pagination
							@size-change="onTodoSizeChange"
							@current-change="onTodoCurrentChange"
							class="mt15"
							:pager-count="5"
							:page-sizes="[10, 20, 30, 50]"
							v-model:current-page="state.todo.param.pageNum"
							background
							v-model:page-size="state.todo.param.pageSize"
							layout="total, sizes, prev, pager, next, jumper"
							:total="state.todo.total"
						/>
					</el-tab-pane>

					<el-tab-pane v-if="hasHandledPermission" label="经手记录" name="handled">
						<div class="app-search mb15">
							<el-select v-if="canUseTypeOptions" v-model="state.handled.param.typeId" size="default" placeholder="工单类型" style="max-width: 150px" clearable>
								<el-option v-for="item in typeOptions" :key="item.id" :label="item.name" :value="item.id" />
							</el-select>
							<el-select v-model="state.handled.param.status" size="default" placeholder="状态" style="max-width: 120px; margin-left: 10px" clearable>
								<el-option v-for="item in TICKET_STATUS_OPTIONS" :key="item.value" :label="item.label" :value="item.value" />
							</el-select>
							<el-input
								v-model="state.handled.param.keyword"
								size="default"
								placeholder="工单号 / 标题"
								style="max-width: 180px; margin-left: 10px"
								clearable
								@keyup.enter="onHandledSearch"
							/>
							<el-button size="default" plain type="primary" class="ml10" @click="onHandledSearch">
								<el-icon><ele-Search /></el-icon>
								查询
							</el-button>
							<el-button size="default" plain type="info" class="ml10" @click="onHandledReset">
								<el-icon><ele-Refresh /></el-icon>
								重置
							</el-button>
						</div>

						<el-table :data="state.handled.data" v-loading="state.handled.loading" style="width: 100%">
							<template #empty>
								<el-empty :image-size="72" description="暂无经手工单" />
							</template>
							<el-table-column label="工单号" width="175">
								<template #default="scope"><span class="og-num ticket-no">{{ scope.row.ticketNo }}</span></template>
							</el-table-column>
							<el-table-column label="标题" min-width="200" show-overflow-tooltip>
								<template #default="scope">
									<el-link v-if="canViewDetail" type="primary" :underline="false" @click="onView(scope.row)">{{ scope.row.title }}</el-link>
									<span v-else>{{ scope.row.title }}</span>
								</template>
							</el-table-column>
							<el-table-column prop="typeName" label="类型" width="110" show-overflow-tooltip />
							<el-table-column prop="applicantName" label="申请人" width="110" show-overflow-tooltip />
							<el-table-column label="状态" width="90">
								<template #default="scope">
									<el-tag :type="statusTag(scope.row.status)" size="small">{{ statusLabel(scope.row.status) }}</el-tag>
								</template>
							</el-table-column>
							<el-table-column label="当前节点" width="150" show-overflow-tooltip>
								<template #default="scope">{{ currentNodeText(scope.row) }}</template>
							</el-table-column>
							<el-table-column label="提交时间" width="150">
								<template #default="scope">{{ formatShortTime(scope.row.submittedAt) }}</template>
							</el-table-column>
							<el-table-column label="SLA 截止" width="150">
								<template #default="scope">
									<div>{{ scope.row.dueAt ? formatShortTime(scope.row.dueAt) : '不限' }}</div>
									<el-tag v-if="scope.row.overdue" type="danger" size="small" class="sla-tag">已超时</el-tag>
									<el-tag v-else-if="scope.row.overdueCompleted" type="warning" size="small" class="sla-tag">超时完成</el-tag>
								</template>
							</el-table-column>
							<el-table-column label="操作" width="90" fixed="right">
								<template #default="scope">
									<el-button size="small" text type="primary" v-auths="['ticket:detail']" @click="onView(scope.row)">详情</el-button>
								</template>
							</el-table-column>
						</el-table>

						<el-pagination
							@size-change="onHandledSizeChange"
							@current-change="onHandledCurrentChange"
							class="mt15"
							:pager-count="5"
							:page-sizes="[10, 20, 30, 50]"
							v-model:current-page="state.handled.param.pageNum"
							background
							v-model:page-size="state.handled.param.pageSize"
							layout="total, sizes, prev, pager, next, jumper"
							:total="state.handled.total"
						/>
					</el-tab-pane>
				</el-tabs>
			</el-card>

			<ApproveDialog ref="approveDialogRef" @done="onApproveDone" />
			<DetailDrawer ref="detailDrawerRef" @refresh="onDetailRefresh" />
		</div>
	</div>
</template>

<script setup lang="ts" name="ticketTodoIndex">
import { computed, onMounted, reactive, ref, watch } from 'vue';
import { useTicketApi } from '/@/api/ticket';
import type { RowTicketItemType, TicketTypeOptionType } from '/@/types/views';
import {
	formatShortTime,
	statusLabel,
	statusTag,
	TICKET_PRIORITY_OPTIONS,
	TICKET_STATUS_OPTIONS,
} from '/@/views/ticket/components/dict';
import ApproveDialog from '/@/views/ticket/components/approveDialog.vue';
import DetailDrawer from '/@/views/ticket/components/detailDrawer.vue';
import { hasTicketPerm } from '/@/views/ticket/components/ticketActions';

const ticketApi = useTicketApi();
const approveDialogRef = ref();
const detailDrawerRef = ref();
const typeOptions = ref<TicketTypeOptionType[]>([]);
const activeTab = ref<'todo' | 'handled'>('todo');

const state = reactive({
	todo: {
		data: [] as RowTicketItemType[],
		total: 0,
		loading: false,
		param: {
			pageNum: 1,
			pageSize: 10,
			typeId: undefined as number | undefined,
			priority: '',
			keyword: '',
		},
	},
	handled: {
		data: [] as RowTicketItemType[],
		total: 0,
		loading: false,
		param: {
			pageNum: 1,
			pageSize: 10,
			typeId: undefined as number | undefined,
			status: '',
			keyword: '',
		},
	},
});

const hasHandledPermission = computed(() => hasTicketPerm('ticket:handled:list'));
const canUseTypeOptions = computed(() => hasTicketPerm('ticket:type:options'));
const canViewDetail = computed(() => hasTicketPerm('ticket:detail'));

const buildQuery = (param: Record<string, any>) => {
	const query: Record<string, any> = { pageNum: param.pageNum, pageSize: param.pageSize };
	if (param.typeId) query.typeId = param.typeId;
	if (param.priority) query.priority = param.priority;
	if (param.status) query.status = param.status;
	if (param.keyword && String(param.keyword).trim()) query.keyword = String(param.keyword).trim();
	return query;
};

const loadTodo = async () => {
	state.todo.loading = true;
	try {
		const res = await ticketApi.getTodoPage(buildQuery(state.todo.param) as any);
		if (res && res.code === 200) {
			state.todo.data = res.data || [];
			state.todo.total = res.total || 0;
		}
	} catch (error) {
		// 拦截器已提示
	} finally {
		state.todo.loading = false;
	}
};

const loadHandled = async () => {
	if (!hasHandledPermission.value) return;
	state.handled.loading = true;
	try {
		const res = await ticketApi.getHandledPage(buildQuery(state.handled.param) as any);
		if (res && res.code === 200) {
			state.handled.data = res.data || [];
			state.handled.total = res.total || 0;
		}
	} catch (error) {
		// 拦截器已提示
	} finally {
		state.handled.loading = false;
	}
};

const loadTypeOptions = async () => {
	if (!canUseTypeOptions.value) return;
	try {
		const res = await ticketApi.getTypeOptions();
		if (res && res.code === 200) typeOptions.value = res.data || [];
	} catch (error) {
		// 降级为无类型筛选
	}
};

onMounted(async () => {
	await loadTypeOptions();
	loadTodo();
});

watch(activeTab, (tab) => {
	if (tab === 'handled') {
		if (hasHandledPermission.value) loadHandled();
	} else {
		loadTodo();
	}
});

const onTodoSearch = () => {
	state.todo.param.pageNum = 1;
	loadTodo();
};

const onTodoReset = () => {
	state.todo.param.typeId = undefined;
	state.todo.param.priority = '';
	state.todo.param.keyword = '';
	state.todo.param.pageNum = 1;
	loadTodo();
};

const onTodoCurrentChange = (val: number) => {
	state.todo.param.pageNum = val;
	loadTodo();
};

const onTodoSizeChange = (val: number) => {
	state.todo.param.pageSize = val;
	loadTodo();
};

const onHandledSearch = () => {
	state.handled.param.pageNum = 1;
	loadHandled();
};

const onHandledReset = () => {
	state.handled.param.typeId = undefined;
	state.handled.param.status = '';
	state.handled.param.keyword = '';
	state.handled.param.pageNum = 1;
	loadHandled();
};

const onHandledCurrentChange = (val: number) => {
	state.handled.param.pageNum = val;
	loadHandled();
};

const onHandledSizeChange = (val: number) => {
	state.handled.param.pageSize = val;
	loadHandled();
};

const currentNodeText = (row: RowTicketItemType): string => {
	if (!row.currentNodeName) return '—';
	return row.currentNodeSeq ? `${row.currentNodeSeq}. ${row.currentNodeName}` : row.currentNodeName;
};

const onView = (row: RowTicketItemType) => {
	detailDrawerRef.value?.openDrawer(row.id);
};

const onOpenApprove = (mode: 'approve' | 'reject', row: RowTicketItemType) => {
	approveDialogRef.value?.openDialog(mode, row);
};

const refreshActive = () => {
	if (activeTab.value === 'todo') loadTodo();
	else loadHandled();
};

const onApproveDone = () => {
	loadTodo();
	detailDrawerRef.value?.refresh();
	if (activeTab.value === 'handled') loadHandled();
};

const onDetailRefresh = () => {
	refreshActive();
};
</script>

<style scoped lang="scss">
.layout-padding-view {
	overflow-y: auto;
}

.ticket-page {
	> * {
		flex-shrink: 0;
		min-height: max-content;
	}
}

.ticket-no {
	font-size: 12px;
	color: var(--el-text-color-regular);
}

.sla-tag {
	margin-top: 4px;
}
</style>
