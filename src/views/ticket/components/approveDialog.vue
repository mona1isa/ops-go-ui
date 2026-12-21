<template>
	<el-dialog v-model="state.visible" :title="state.mode === 'approve' ? '同意审批' : '驳回审批'" width="560px" :close-on-click-modal="false">
		<template v-if="state.ticket">
			<el-descriptions :column="1" border size="small" class="mb15">
				<el-descriptions-item label="工单号">{{ state.ticket.ticketNo || '—' }}</el-descriptions-item>
				<el-descriptions-item label="标题">{{ state.ticket.title || '—' }}</el-descriptions-item>
				<el-descriptions-item label="类型">{{ state.ticket.typeName || '—' }}</el-descriptions-item>
				<el-descriptions-item label="申请人">{{ state.ticket.applicantName || '—' }}</el-descriptions-item>
				<el-descriptions-item label="当前节点">{{ state.ticket.currentNodeName || '—' }}</el-descriptions-item>
			</el-descriptions>
			<el-form label-width="80px" @submit.prevent>
				<el-form-item :label="state.mode === 'approve' ? '审批意见' : '驳回原因'" :required="state.mode === 'reject'">
					<el-input
						v-model="state.comment"
						type="textarea"
						:rows="4"
						maxlength="1000"
						show-word-limit
						:placeholder="state.mode === 'approve' ? '审批意见（可选）' : '请填写驳回原因（必填）'"
					/>
				</el-form-item>
			</el-form>
		</template>
		<template #footer>
			<el-button @click="state.visible = false">取消</el-button>
			<el-button
				v-if="state.mode === 'approve'"
				type="success"
				:loading="state.loading"
				:disabled="state.loading"
				v-auths="['ticket:approve']"
				@click="onSubmit"
			>
				同意
			</el-button>
			<el-button
				v-else
				type="danger"
				:loading="state.loading"
				:disabled="state.loading"
				v-auths="['ticket:reject']"
				@click="onSubmit"
			>
				驳回
			</el-button>
		</template>
	</el-dialog>
</template>

<script setup lang="ts" name="ticketApproveDialog">
import { reactive } from 'vue';
import { ElMessage } from 'element-plus';
import { useTicketApi } from '/@/api/ticket';
import { getErrorStatus, handleTicketActionError } from '/@/views/ticket/components/ticketActions';

const emit = defineEmits(['done']);
const ticketApi = useTicketApi();

const state = reactive({
	visible: false,
	loading: false,
	mode: 'approve' as 'approve' | 'reject',
	ticket: null as any,
	comment: '',
});

const openDialog = (mode: 'approve' | 'reject', ticket: any) => {
	state.mode = mode;
	state.ticket = ticket;
	state.comment = '';
	state.visible = true;
};

const onSubmit = async () => {
	if (state.loading || !state.ticket) return;
	const comment = state.comment.trim();
	if (state.mode === 'reject' && !comment) {
		ElMessage.warning('请填写驳回原因');
		return;
	}
	state.loading = true;
	try {
		const res =
			state.mode === 'approve'
				? await ticketApi.approveTicket({ id: state.ticket.id, comment })
				: await ticketApi.rejectTicket({ id: state.ticket.id, comment });
		if (res && res.code === 200) {
			ElMessage.success(state.mode === 'approve' ? '已同意' : '已驳回');
			state.visible = false;
			emit('done');
		} else if (res && res.msg) {
			ElMessage.error(res.msg);
		}
	} catch (error) {
		const status = getErrorStatus(error);
		if (status === 403 || status === 409) {
			// 状态变化或权限不足：关闭弹框并刷新列表与详情
			state.visible = false;
		}
		handleTicketActionError(error, () => emit('done'));
	} finally {
		state.loading = false;
	}
};

defineExpose({ openDialog });
</script>
