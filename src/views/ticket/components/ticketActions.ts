import { ElMessage, ElMessageBox } from 'element-plus';
import { useTicketApi } from '/@/api/ticket';
import { useUserInfo } from '/@/stores/userInfo';

/** 当前用户是否拥有指定权限点（超管判据与 authDirective / 后端 Casbin 保持一致） */
export function hasTicketPerm(perm: string): boolean {
	const info = useUserInfo().userInfos;
	const perms = info.authBtnList || [];
	return info.username === 'admin' || Number(info.id) === 1 || perms.includes(perm);
}

export const getErrorStatus = (error: any): number => {
	return Number(error?.response?.status || error?.response?.data?.code || 0);
};

export const getErrorMessage = (error: any, fallback: string): string => {
	return error?.response?.data?.msg || error?.response?.data?.message || error?.message || fallback;
};

/**
 * 工单动作统一错误处理：
 * - 403 / 409：清理拦截器已弹提示，改为展示服务端中文原因，并触发刷新（列表 + 详情）
 * - 其他状态（400 等）：由 axios 拦截器统一提示，不重复弹窗
 */
export function handleTicketActionError(error: any, refresh?: () => void) {
	const status = getErrorStatus(error);
	if (status === 403 || status === 409) {
		ElMessage.closeAll();
		ElMessage.error(getErrorMessage(error, status === 409 ? '工单状态已变化，请刷新' : '无权执行该操作'));
		refresh?.();
	}
}

export async function confirmTicketAction(message: string, title: string): Promise<boolean> {
	try {
		await ElMessageBox.confirm(message, title, {
			confirmButtonText: '确定',
			cancelButtonText: '取消',
			type: 'warning',
		});
		return true;
	} catch (error) {
		return false;
	}
}

export async function askTicketText(
	title: string,
	label: string,
	options: { required?: boolean; requiredMessage?: string; placeholder?: string } = {}
): Promise<string | null> {
	try {
		const res = await ElMessageBox.prompt(label, title, {
			confirmButtonText: '确定',
			cancelButtonText: '取消',
			inputType: 'textarea',
			inputPlaceholder: options.placeholder || '',
			inputValidator: (value: string) => {
				const text = String(value ?? '').trim();
				if (options.required && !text) return options.requiredMessage || '请输入内容';
				if (text.length > 1000) return '内容不能超过 1000 字';
				return true;
			},
		});
		return String(res.value ?? '').trim();
	} catch (error) {
		return null;
	}
}

/**
 * 列表 / 详情共用的工单状态动作。
 * 每个方法成功后调用 refresh()，遇到 403/409 时提示并同样触发 refresh()。
 */
export function useTicketActions(refresh: () => void) {
	const ticketApi = useTicketApi();

	const run = async (req: Promise<any>, successMsg: string): Promise<boolean> => {
		try {
			const res = await req;
			if (res && res.code === 200) {
				ElMessage.success(successMsg);
				refresh();
				return true;
			}
			if (res && res.msg) ElMessage.error(res.msg);
			return false;
		} catch (error) {
			handleTicketActionError(error, refresh);
			return false;
		}
	};

	return {
		submit: (row: { id: number }) => run(ticketApi.submitTicket({ id: row.id }), '已提交审批'),
		remove: async (row: { id: number; title: string }) => {
			if (!(await confirmTicketAction(`此操作将删除工单「${row.title}」，删除后不可恢复，是否继续？`, '删除工单'))) return false;
			return run(ticketApi.deleteTicket({ id: row.id }), '删除成功');
		},
		withdraw: async (row: { id: number }) => {
			const comment = await askTicketText('撤回工单', '撤回说明（可选）', { placeholder: '可填写撤回原因' });
			if (comment === null) return false;
			return run(ticketApi.withdrawTicket({ id: row.id, comment }), '已撤回');
		},
		cancel: async (row: { id: number }) => {
			const comment = await askTicketText('取消工单', '取消原因（必填）', {
				required: true,
				requiredMessage: '请填写取消原因',
				placeholder: '请说明取消原因',
			});
			if (comment === null) return false;
			return run(ticketApi.cancelTicket({ id: row.id, comment }), '已取消');
		},
		startExecute: async (row: { id: number }) => {
			if (!(await confirmTicketAction('确认开始执行该工单？', '开始执行'))) return false;
			return run(ticketApi.startExecuteTicket({ id: row.id }), '已开始执行');
		},
		complete: async (row: { id: number }) => {
			const result = await askTicketText('完成工单', '执行结果（可选）', { placeholder: '填写处理结果或完成说明' });
			if (result === null) return false;
			return run(ticketApi.completeTicket({ id: row.id, result }), '已完成');
		},
		close: async (row: { id: number }) => {
			const comment = await askTicketText('关闭工单', '关闭说明（可选）', { placeholder: '可填写关闭原因' });
			if (comment === null) return false;
			return run(ticketApi.closeTicket({ id: row.id, comment }), '已关闭');
		},
	};
}
