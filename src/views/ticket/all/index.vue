<template>
	<div class="layout-padding">
		<div class="layout-padding-view layout-padding-auto ticket-page">
			<el-card shadow="hover">
				<div class="app-search mb15">
					<el-select v-model="state.tableData.param.status" size="default" placeholder="状态" style="max-width: 120px" clearable>
						<el-option v-for="item in TICKET_STATUS_OPTIONS" :key="item.value" :label="item.label" :value="item.value" />
					</el-select>
					<el-select v-if="canUseTypeOptions" v-model="state.tableData.param.typeId" size="default" placeholder="工单类型" style="max-width: 140px; margin-left: 10px" clearable>
						<el-option v-for="item in typeOptions" :key="item.id" :label="item.name" :value="item.id" />
					</el-select>
					<el-select v-model="state.tableData.param.priority" size="default" placeholder="优先级" style="max-width: 110px; margin-left: 10px" clearable>
						<el-option v-for="item in TICKET_PRIORITY_OPTIONS" :key="item.value" :label="item.label" :value="item.value" />
					</el-select>
					<el-input
						v-model="state.tableData.param.applicant"
						size="default"
						placeholder="申请人"
						style="max-width: 130px; margin-left: 10px"
						clearable
						@keyup.enter="onSearch"
					/>
					<el-input
						v-model="state.tableData.param.keyword"
						size="default"
						placeholder="工单号 / 标题"
						style="max-width: 180px; margin-left: 10px"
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
						style="width: 260px; margin-left: 10px"
					/>
					<span class="overdue-switch">
						<el-switch v-model="overdueOnly" />
						<span>仅看超时</span>
					</span>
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
						<el-empty :image-size="72" description="暂无工单" />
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
					<el-table-column label="状态" width="90">
						<template #default="scope">
							<el-tag :type="statusTag(scope.row.status)" size="small">{{ statusLabel(scope.row.status) }}</el-tag>
						</template>
					</el-table-column>
					<el-table-column label="优先级" width="80">
						<template #default="scope">
							<el-tag :type="priorityTag(scope.row.priority)" size="small" effect="plain">{{ priorityLabel(scope.row.priority) }}</el-tag>
						</template>
					</el-table-column>
					<el-table-column prop="applicantName" label="申请人" width="110" show-overflow-tooltip />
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
					<el-table-column label="操作" width="300" fixed="right">
						<template #default="scope">
							<el-button size="small" text type="primary" v-auths="['ticket:detail']" @click="onView(scope.row)">详情</el-button>
							<el-button
								v-if="['pending', 'approving', 'approved', 'executing'].includes(scope.row.status)"
								size="small"
								text
								type="danger"
								v-auths="['ticket:cancel']"
								@click="onCancel(scope.row)"
							>
								取消
							</el-button>
							<el-button
								v-if="scope.row.status === 'approved' && needExecuteOf(scope.row) === '1'"
								size="small"
								text
								type="primary"
								v-auths="['ticket:execute']"
								@click="onStartExecute(scope.row)"
							>
								开始执行
							</el-button>
							<el-button
								v-if="scope.row.status === 'executing' || (scope.row.status === 'approved' && needExecuteOf(scope.row) === '0')"
								size="small"
								text
								type="success"
								v-auths="['ticket:complete']"
								@click="onComplete(scope.row)"
							>
								完成
							</el-button>
							<el-button
								v-if="['approved', 'completed', 'rejected'].includes(scope.row.status)"
								size="small"
								text
								type="primary"
								v-auths="['ticket:close']"
								@click="onClose(scope.row)"
							>
								关闭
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

			<DetailDrawer ref="detailDrawerRef" :show-edit="false" @refresh="getTableData" />
		</div>
	</div>
</template>

<script setup lang="ts" name="ticketAllIndex">
import { computed, onMounted, reactive, ref } from 'vue';
import { dayjs } from 'element-plus';
import { useTicketApi } from '/@/api/ticket';
import type { RowTicketItemType, TicketTypeOptionType } from '/@/types/views';
import {
	formatShortTime,
	priorityLabel,
	priorityTag,
	rowNeedExecute,
	statusLabel,
	statusTag,
	TICKET_PRIORITY_OPTIONS,
	TICKET_STATUS_OPTIONS,
} from '/@/views/ticket/components/dict';
import { hasTicketPerm, useTicketActions } from '/@/views/ticket/components/ticketActions';
import DetailDrawer from '/@/views/ticket/components/detailDrawer.vue';

const ticketApi = useTicketApi();
const detailDrawerRef = ref();
const overdueOnly = ref(false);
const typeOptions = ref<TicketTypeOptionType[]>([]);
const dateRange = ref<[string, string] | null>(null);
const canUseTypeOptions = computed(() => hasTicketPerm('ticket:type:options'));
const canViewDetail = computed(() => hasTicketPerm('ticket:detail'));

const state = reactive({
	tableData: {
		data: [] as RowTicketItemType[],
		total: 0,
		loading: false,
		param: {
			pageNum: 1,
			pageSize: 10,
			status: '',
			typeId: undefined as number | undefined,
			priority: '',
			applicant: '',
			keyword: '',
		},
	},
});

const refreshAll = () => {
	getTableData();
	detailDrawerRef.value?.refresh();
};

const ticketActions = useTicketActions(refreshAll);

const buildQuery = () => {
	const p = state.tableData.param;
	const query: Record<string, any> = { pageNum: p.pageNum, pageSize: p.pageSize };
	if (p.status) query.status = p.status;
	if (p.typeId) query.typeId = p.typeId;
	if (p.priority) query.priority = p.priority;
	if (p.applicant && p.applicant.trim()) query.applicant = p.applicant.trim();
	if (p.keyword && p.keyword.trim()) query.keyword = p.keyword.trim();
	if (overdueOnly.value) query.overdue = 'true';
	if (dateRange.value && dateRange.value.length === 2) {
		query.startAt = dayjs(dateRange.value[0]).startOf('day').unix();
		query.endAt = dayjs(dateRange.value[1]).endOf('day').unix();
	}
	return query;
};

const getTableData = async () => {
	state.tableData.loading = true;
	try {
		const res = await ticketApi.getAllPage(buildQuery() as any);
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
	getTableData();
});

const onSearch = () => {
	state.tableData.param.pageNum = 1;
	getTableData();
};

const onReset = () => {
	state.tableData.param.status = '';
	state.tableData.param.typeId = undefined;
	state.tableData.param.priority = '';
	state.tableData.param.applicant = '';
	state.tableData.param.keyword = '';
	state.tableData.param.pageNum = 1;
	overdueOnly.value = false;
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

const needExecuteOf = (row: RowTicketItemType): string => {
	return rowNeedExecute(row, typeOptions.value);
};

const currentNodeText = (row: RowTicketItemType): string => {
	if (!row.currentNodeName) return '—';
	return row.currentNodeSeq ? `${row.currentNodeSeq}. ${row.currentNodeName}` : row.currentNodeName;
};

const onView = (row: RowTicketItemType) => {
	detailDrawerRef.value?.openDrawer(row.id);
};

const onCancel = (row: RowTicketItemType) => ticketActions.cancel(row);
const onStartExecute = (row: RowTicketItemType) => ticketActions.startExecute(row);
const onComplete = (row: RowTicketItemType) => ticketActions.complete(row);
const onClose = (row: RowTicketItemType) => ticketActions.close(row);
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

.overdue-switch {
	display: inline-flex;
	align-items: center;
	gap: 6px;
	margin-left: 12px;
	font-size: 13px;
	color: var(--el-text-color-secondary);
}

.ticket-no {
	font-size: 12px;
	color: var(--el-text-color-regular);
}

.sla-tag {
	margin-top: 4px;
}
</style>
