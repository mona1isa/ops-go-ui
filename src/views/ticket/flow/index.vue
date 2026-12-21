<template>
	<div class="layout-padding">
		<div class="layout-padding-view layout-padding-auto ticket-page">
			<el-card shadow="hover">
				<div class="app-search mb15">
					<el-input v-model="state.tableData.param.keyword" size="default" placeholder="流程名称" style="max-width: 180px" clearable @keyup.enter="onSearch" />
					<el-select v-model="state.tableData.param.enabled" size="default" placeholder="启用状态" style="max-width: 120px; margin-left: 10px" clearable>
						<el-option label="启用" value="1" />
						<el-option label="停用" value="0" />
					</el-select>
					<el-button size="default" plain type="primary" class="ml10" @click="onSearch">
						<el-icon><ele-Search /></el-icon>
						查询
					</el-button>
					<el-button size="default" plain type="info" class="ml10" @click="onReset">
						<el-icon><ele-Refresh /></el-icon>
						重置
					</el-button>
					<el-button size="default" plain type="success" class="ml10" v-auths="['ticket:flow:add']" @click="onOpenAdd">
						<el-icon><ele-FolderAdd /></el-icon>
						新增流程
					</el-button>
				</div>

				<el-table :data="state.tableData.data" v-loading="state.tableData.loading" style="width: 100%">
					<template #empty>
						<el-empty :image-size="72" description="暂无审批流程">
							<el-button v-auths="['ticket:flow:add']" type="primary" plain @click="onOpenAdd">新增流程</el-button>
						</el-empty>
					</template>
					<el-table-column prop="name" label="名称" min-width="140" show-overflow-tooltip />
					<el-table-column label="说明" min-width="160" show-overflow-tooltip>
						<template #default="scope">{{ scope.row.description || '—' }}</template>
					</el-table-column>
					<el-table-column label="节点概览" min-width="320">
						<template #default="scope">
							<span class="node-overview">{{ nodeOverview(scope.row) }}</span>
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
								v-auths="['ticket:flow:toggle']"
								@click="onToggle(scope.row)"
							/>
						</template>
					</el-table-column>
					<el-table-column label="操作" width="140" fixed="right">
						<template #default="scope">
							<el-button size="small" text type="primary" v-auths="['ticket:flow:edit']" @click="onOpenEdit(scope.row)">修改</el-button>
							<el-button size="small" text type="danger" v-auths="['ticket:flow:delete']" @click="onRowDel(scope.row)">删除</el-button>
						</template>
					</el-table-column>
				</el-table>

				<el-pagination
					@size-change="onHandleSizeChange"
					@current-change="onHandleCurrentChange"
					class="mt15"
					:pager-count="5"
					:page-sizes="[10, 20, 30]"
					v-model:current-page="state.tableData.param.pageNum"
					background
					v-model:page-size="state.tableData.param.pageSize"
					layout="total, sizes, prev, pager, next, jumper"
					:total="state.tableData.total"
				/>
			</el-card>
			<FlowDialog ref="flowDialogRef" @refresh="getTableData" />
		</div>
	</div>
</template>

<script setup lang="ts" name="ticketFlowIndex">
import { onMounted, reactive, ref } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { useTicketApi } from '/@/api/ticket';
import type { RowTicketFlowType } from '/@/types/views';
import { approverTypeLabel } from '/@/views/ticket/components/dict';
import { handleTicketActionError } from '/@/views/ticket/components/ticketActions';
import FlowDialog from '/@/views/ticket/flow/dialog.vue';

const ticketApi = useTicketApi();
const flowDialogRef = ref();

const state = reactive<TicketFlowTableType>({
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

const nodeOverview = (row: RowTicketFlowType) => {
	const nodes = row.nodes || [];
	if (nodes.length === 0) return '无节点';
	return nodes
		.slice()
		.sort((a, b) => a.seq - b.seq)
		.map((node) => `${node.seq}. ${node.name}（${approverTypeLabel(node.approverType)}：${(node.approverNames || []).join('、') || '—'}）`)
		.join(' → ');
};

const buildQuery = () => {
	const p = state.tableData.param;
	const query: Record<string, any> = { pageNum: p.pageNum, pageSize: p.pageSize };
	if (p.keyword && String(p.keyword).trim()) query.keyword = String(p.keyword).trim();
	if (p.enabled) query.enabled = p.enabled;
	return query;
};

const getTableData = async () => {
	state.tableData.loading = true;
	try {
		const res = await ticketApi.getFlowPage(buildQuery() as any);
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

const onSearch = () => {
	state.tableData.param.pageNum = 1;
	getTableData();
};

const onReset = () => {
	state.tableData.param.keyword = '';
	state.tableData.param.enabled = '';
	state.tableData.param.pageNum = 1;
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

const onOpenAdd = () => {
	flowDialogRef.value.openDialog('add');
};

const onOpenEdit = (row: RowTicketFlowType) => {
	flowDialogRef.value.openDialog('edit', row);
};

const onToggle = async (row: RowTicketFlowType) => {
	try {
		const res = await ticketApi.toggleFlow({ id: row.id, enabled: row.enabled });
		if (res && res.code === 200) {
			ElMessage.success('修改成功');
			getTableData();
		}
	} catch (error) {
		handleTicketActionError(error, getTableData);
		getTableData();
	}
};

const onRowDel = (row: RowTicketFlowType) => {
	ElMessageBox.confirm(`此操作将删除审批流程「${row.name}」，是否继续？`, '提示', {
		confirmButtonText: '确认',
		cancelButtonText: '取消',
		type: 'warning',
	})
		.then(async () => {
			try {
				const res = await ticketApi.deleteFlow({ id: row.id });
				if (res && res.code === 200) {
					ElMessage.success('删除成功');
					getTableData();
				}
			} catch (error) {
				handleTicketActionError(error, getTableData);
			}
		})
		.catch(() => {});
};

onMounted(() => {
	getTableData();
});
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

.node-overview {
	font-size: 12px;
	line-height: 1.6;
	color: var(--el-text-color-regular);
}
</style>
