<template>
	<div class="layout-padding">
		<div class="layout-padding-view layout-padding-auto ticket-page">
			<el-card shadow="hover">
				<div class="app-search mb15">
					<el-input v-model="state.tableData.param.keyword" size="default" placeholder="类型名称 / 编码" style="max-width: 180px" clearable @keyup.enter="onSearch" />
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
					<el-button size="default" plain type="success" class="ml10" v-auths="['ticket:type:add']" @click="onOpenAdd">
						<el-icon><ele-FolderAdd /></el-icon>
						新增类型
					</el-button>
				</div>

				<el-table :data="state.tableData.data" v-loading="state.tableData.loading" style="width: 100%">
					<template #empty>
						<el-empty :image-size="72" description="暂无工单类型">
							<el-button v-auths="['ticket:type:add']" type="primary" plain @click="onOpenAdd">新增类型</el-button>
						</el-empty>
					</template>
					<el-table-column prop="id" label="ID" width="60" />
					<el-table-column prop="name" label="名称" min-width="130" show-overflow-tooltip />
					<el-table-column prop="code" label="编码" min-width="110" show-overflow-tooltip />
					<el-table-column label="需执行" width="80">
						<template #default="scope">
							<el-tag :type="scope.row.needExecute === '1' ? 'warning' : 'info'" size="small">{{ scope.row.needExecute === '1' ? '需要' : '不需要' }}</el-tag>
						</template>
					</el-table-column>
					<el-table-column label="允许自审" width="90">
						<template #default="scope">
							<el-tag :type="scope.row.allowSelfApprove === '1' ? 'warning' : 'info'" size="small">{{ scope.row.allowSelfApprove === '1' ? '允许' : '禁止' }}</el-tag>
						</template>
					</el-table-column>
					<el-table-column label="审批流程" min-width="140" show-overflow-tooltip>
						<template #default="scope">{{ scope.row.flowName || '—' }}</template>
					</el-table-column>
					<el-table-column label="SLA（小时）" width="105">
						<template #default="scope">{{ scope.row.slaHours > 0 ? scope.row.slaHours : '不限' }}</template>
					</el-table-column>
					<el-table-column prop="sort" label="排序" width="70" />
					<el-table-column label="内置" width="75">
						<template #default="scope">
							<el-tag :type="scope.row.builtin === '1' ? 'primary' : 'info'" size="small" effect="plain">{{ scope.row.builtin === '1' ? '内置' : '自定义' }}</el-tag>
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
								v-auths="['ticket:type:toggle']"
								@click="onToggle(scope.row)"
							/>
						</template>
					</el-table-column>
					<el-table-column label="操作" width="140" fixed="right">
						<template #default="scope">
							<el-button size="small" text type="primary" v-auths="['ticket:type:edit']" @click="onOpenEdit(scope.row)">修改</el-button>
							<el-button
								v-if="scope.row.builtin !== '1'"
								size="small"
								text
								type="danger"
								v-auths="['ticket:type:delete']"
								@click="onRowDel(scope.row)"
							>
								删除
							</el-button>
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
			<TypeDialog ref="typeDialogRef" @refresh="getTableData" />
		</div>
	</div>
</template>

<script setup lang="ts" name="ticketTypeIndex">
import { onMounted, reactive, ref } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { useTicketApi } from '/@/api/ticket';
import type { RowTicketTypeItem } from '/@/types/views';
import { handleTicketActionError } from '/@/views/ticket/components/ticketActions';
import TypeDialog from '/@/views/ticket/type/dialog.vue';

const ticketApi = useTicketApi();
const typeDialogRef = ref();

const state = reactive<TicketTypeTableType>({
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
		const res = await ticketApi.getTypePage(buildQuery() as any);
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
	typeDialogRef.value.openDialog('add');
};

const onOpenEdit = (row: RowTicketTypeItem) => {
	typeDialogRef.value.openDialog('edit', row);
};

const onToggle = async (row: RowTicketTypeItem) => {
	try {
		const res = await ticketApi.toggleType({ id: row.id, enabled: row.enabled });
		if (res && res.code === 200) {
			ElMessage.success('修改成功');
			getTableData();
		}
	} catch (error) {
		// 失败时刷新列表以恢复开关状态
		handleTicketActionError(error, getTableData);
		getTableData();
	}
};

const onRowDel = (row: RowTicketTypeItem) => {
	ElMessageBox.confirm(`此操作将删除工单类型「${row.name}」，是否继续？`, '提示', {
		confirmButtonText: '确认',
		cancelButtonText: '取消',
		type: 'warning',
	})
		.then(async () => {
			try {
				const res = await ticketApi.deleteType({ id: row.id });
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

// 外层为定高弹性列容器，el-card 自带 overflow:hidden 时会压缩卡片并裁掉内容
.ticket-page {
	> * {
		flex-shrink: 0;
		min-height: max-content;
	}
}
</style>
