import { dayjs } from 'element-plus';

// 工单状态字典，与 ops-go/services/ticket/state.go 保持一致
export const TICKET_STATUS_OPTIONS = [
	{ label: '草稿', value: 'draft', tag: 'info' },
	{ label: '待审批', value: 'pending', tag: 'warning' },
	{ label: '审批中', value: 'approving', tag: 'primary' },
	{ label: '已通过', value: 'approved', tag: 'success' },
	{ label: '已驳回', value: 'rejected', tag: 'danger' },
	{ label: '执行中', value: 'executing', tag: 'warning' },
	{ label: '已完成', value: 'completed', tag: 'success' },
	{ label: '已关闭', value: 'closed', tag: 'info' },
	{ label: '已取消', value: 'cancelled', tag: 'info' },
];

export const TICKET_PRIORITY_OPTIONS = [
	{ label: '低', value: 'low', tag: 'info' },
	{ label: '普通', value: 'normal', tag: 'primary' },
	{ label: '高', value: 'high', tag: 'warning' },
	{ label: '紧急', value: 'urgent', tag: 'danger' },
];

export const TICKET_NODE_STATUS_OPTIONS = [
	{ label: '未轮到', value: 'waiting', tag: 'info' },
	{ label: '处理中', value: 'active', tag: 'primary' },
	{ label: '已同意', value: 'approved', tag: 'success' },
	{ label: '已驳回', value: 'rejected', tag: 'danger' },
	{ label: '已作废', value: 'cancelled', tag: 'info' },
];

export const TICKET_APPROVER_TYPES = [
	{ label: '指定用户', value: 'user' },
	{ label: '指定角色', value: 'role' },
];

export const TICKET_EXECUTOR_OPTIONS = [
	{ label: '无', value: 'none' },
	{ label: '主机授权', value: 'instance_auth' },
	{ label: '任务执行', value: 'task' },
	{ label: 'SQL 执行', value: 'sql' },
	{ label: '证书部署', value: 'cert_deploy' },
];

export const TICKET_ACTION_LABELS: Record<string, string> = {
	submit: '提交',
	approve: '同意',
	reject: '驳回',
	withdraw: '撤回',
	cancel: '取消',
	start_execute: '开始执行',
	complete: '完成',
	close: '关闭',
};

export const TICKET_ACTION_TAGS: Record<string, string> = {
	submit: 'primary',
	approve: 'success',
	reject: 'danger',
	withdraw: 'warning',
	cancel: 'warning',
	start_execute: 'primary',
	complete: 'success',
	close: 'info',
};

// 各类型扩展信息（extra）示例模板（见设计文档 5.8）
export const EXTRA_TEMPLATES: Record<string, string> = {
	permission: '{\n  "instanceIds": [1, 2],\n  "keyIds": [3],\n  "account": "ops"\n}',
	resource: '{\n  "resourceType": "ecs",\n  "spec": "4C8G",\n  "quantity": 1\n}',
	incident: '{\n  "level": "P1",\n  "affectedInstanceIds": [1, 2]\n}',
	change: '{\n  "changeWindow": "2026-12-22 02:00~04:00",\n  "commands": []\n}',
};

const optionOf = (options: { label: string; value: string; tag?: string }[], value?: string) =>
	options.find((item) => item.value === value);

export const statusLabel = (status?: string): string => optionOf(TICKET_STATUS_OPTIONS, status)?.label || status || '—';
export const statusTag = (status?: string): string => optionOf(TICKET_STATUS_OPTIONS, status)?.tag || 'info';

export const priorityLabel = (priority?: string): string => optionOf(TICKET_PRIORITY_OPTIONS, priority)?.label || priority || '—';
export const priorityTag = (priority?: string): string => optionOf(TICKET_PRIORITY_OPTIONS, priority)?.tag || 'info';

export const nodeStatusLabel = (status?: string): string => optionOf(TICKET_NODE_STATUS_OPTIONS, status)?.label || status || '—';
export const nodeStatusTag = (status?: string): string => optionOf(TICKET_NODE_STATUS_OPTIONS, status)?.tag || 'info';

export const actionLabel = (action?: string): string => TICKET_ACTION_LABELS[action || ''] || action || '—';
export const actionTag = (action?: string): string => TICKET_ACTION_TAGS[action || ''] || 'info';

export const approverTypeLabel = (type?: string): string => (type === 'role' ? '角色' : type === 'user' ? '用户' : type || '—');

export const executorLabel = (executor?: string): string => TICKET_EXECUTOR_OPTIONS.find((item) => item.value === executor)?.label || executor || '—';

export const extraTemplate = (code?: string): string => EXTRA_TEMPLATES[code || ''] || '{\n  "key": "value"\n}';

/**
 * 读取工单行的「需执行」快照：
 * 优先使用列表行返回的 needExecute（类型停用后仍保留提交时快照）；
 * 字段缺失时回退到类型选项；仍无法判断则返回空串，由详情抽屉的 detail.actions 决定动作。
 */
export const rowNeedExecute = (
	row: { needExecute?: string; typeId?: number },
	typeOptions: { id: number; needExecute?: string }[] = []
): string => {
	if (row.needExecute === '0' || row.needExecute === '1') return row.needExecute;
	const option = typeOptions.find((item) => item.id === row.typeId);
	if (option && (option.needExecute === '0' || option.needExecute === '1')) return option.needExecute;
	return '';
};

export const formatTime = (value?: string | null, fallback = '—'): string => {
	if (!value) return fallback;
	const d = dayjs(value);
	return d.isValid() ? d.format('YYYY-MM-DD HH:mm:ss') : fallback;
};

export const formatShortTime = (value?: string | null, fallback = '—'): string => {
	if (!value) return fallback;
	const d = dayjs(value);
	return d.isValid() ? d.format('MM-DD HH:mm') : fallback;
};

export const formatNumber2 = (value?: number | null, fallback = '—'): string => {
	if (value === undefined || value === null || Number.isNaN(Number(value))) return fallback;
	return Number(value).toFixed(2);
};

export const formatHours = (value?: number | null): string => {
	if (value === undefined || value === null || Number.isNaN(Number(value))) return '—';
	return `${Number(value).toFixed(2)} 小时`;
};

/** 解析 JSON 文本用于展示：空串返回占位符，非法 JSON 原样展示 */
export const parseJsonText = (text?: string | null): { valid: boolean; pretty: string } => {
	const raw = (text ?? '').trim();
	if (!raw) return { valid: true, pretty: '—' };
	try {
		return { valid: true, pretty: JSON.stringify(JSON.parse(raw), null, 2) };
	} catch (error) {
		return { valid: false, pretty: raw };
	}
};

/** 校验扩展信息/执行器参数：空串允许，否则必须是 JSON 对象 */
export const isJsonObjectText = (text: string): boolean => {
	const raw = String(text ?? '').trim();
	if (!raw) return true;
	try {
		const value = JSON.parse(raw);
		return !!value && typeof value === 'object' && !Array.isArray(value);
	} catch (error) {
		return false;
	}
};
