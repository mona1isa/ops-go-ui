import { ElMessage, ElMessageBox, dayjs } from 'element-plus';
import { useUserInfo } from '/@/stores/userInfo';

export const CONFIG_DEPLOY_STATUS_OPTIONS = [
	{ label: '待确认', value: 'preview', tag: 'info' },
	{ label: '执行中', value: 'running', tag: 'primary' },
	{ label: '全部成功', value: 'success', tag: 'success' },
	{ label: '部分失败', value: 'partial_fail', tag: 'warning' },
	{ label: '全部失败', value: 'failed', tag: 'danger' },
	{ label: '已取消', value: 'cancelled', tag: 'info' },
];

export const CONFIG_DEPLOY_ACTION_OPTIONS = [
	{ label: '下发', value: 'deploy', tag: 'primary' },
	{ label: '回滚', value: 'rollback', tag: 'warning' },
];

export const CONFIG_HOST_STATUS_OPTIONS = [
	{ label: '待执行', value: 'pending', tag: 'info' },
	{ label: '执行中', value: 'running', tag: 'primary' },
	{ label: '成功', value: 'success', tag: 'success' },
	{ label: '失败', value: 'failed', tag: 'danger' },
];

export const CONFIG_HOST_STAGE_OPTIONS = [
	{ label: '准备', value: 'prepare' },
	{ label: '渲染', value: 'render' },
	{ label: '连接', value: 'connect' },
	{ label: '备份', value: 'backup' },
	{ label: '写入', value: 'write' },
	{ label: '替换', value: 'replace' },
	{ label: '校验', value: 'validate' },
	{ label: '重载', value: 'reload' },
	{ label: '完成', value: 'done' },
	{ label: '回滚', value: 'rollback' },
];

export const CONFIG_ANSIBLE_RUN_STATUS_OPTIONS = [
	{ label: '排队', value: 'pending', tag: 'info' },
	{ label: '执行中', value: 'running', tag: 'primary' },
	{ label: '成功', value: 'success', tag: 'success' },
	{ label: '失败', value: 'failed', tag: 'danger' },
	{ label: '超时', value: 'timeout', tag: 'warning' },
	{ label: '已取消', value: 'cancelled', tag: 'info' },
];

export const CONFIG_VAR_SOURCE_OPTIONS = [
	{ label: '默认值', value: 'default', tag: 'info' },
	{ label: '变量集', value: 'varset', tag: 'primary' },
	{ label: '请求覆盖', value: 'override', tag: 'warning' },
	{ label: '额外变量', value: 'extra', tag: 'warning' },
	{ label: '主机内建', value: 'host', tag: 'info' },
	{ label: '未设置', value: 'unset', tag: 'danger' },
];

export const CONFIG_CHANGE_ACTION_OPTIONS = [
	{ label: '发布', value: 'publish', tag: 'success' },
	{ label: '回滚', value: 'rollback', tag: 'warning' },
];

export const CONFIG_TARGET_TYPE_OPTIONS = [
	{ label: '主机', value: 'host' },
	{ label: '分组', value: 'group' },
];

export const CONFIG_FILE_MODE_OPTIONS = ['0644', '0640', '0600', '0755'];

export const CONFIG_VALIDATE_CMD_PRESETS = [
	'nginx -t',
	'httpd -t',
	'systemd-analyze verify /path',
	'bash -n /path',
	'python3 -m py_compile /path',
	'jq empty /path',
	'true',
];

export const CONFIG_RELOAD_CMD_PRESETS = [
	'nginx -s reload',
	'systemctl reload nginx',
	'systemctl restart <service>',
	'apache2ctl graceful',
	'supervisorctl update',
	'true',
];

export const CONFIG_TEMPLATE_CATEGORIES = ['nginx', 'app', 'system'];

type DictOption = { label: string; value: string; tag?: string };

const optionOf = (options: DictOption[], value?: string) => options.find((item) => item.value === value);

export const configStatusLabel = (options: DictOption[], value?: string): string => optionOf(options, value)?.label || value || '—';
export const configStatusTag = (options: DictOption[], value?: string): string => optionOf(options, value)?.tag || 'info';

export const deployStatusLabel = (value?: string) => configStatusLabel(CONFIG_DEPLOY_STATUS_OPTIONS, value);
export const deployStatusTag = (value?: string) => configStatusTag(CONFIG_DEPLOY_STATUS_OPTIONS, value);
export const deployActionLabel = (value?: string) => configStatusLabel(CONFIG_DEPLOY_ACTION_OPTIONS, value);
export const deployActionTag = (value?: string) => configStatusTag(CONFIG_DEPLOY_ACTION_OPTIONS, value);
export const hostStatusLabel = (value?: string) => configStatusLabel(CONFIG_HOST_STATUS_OPTIONS, value);
export const hostStatusTag = (value?: string) => configStatusTag(CONFIG_HOST_STATUS_OPTIONS, value);
export const hostStageLabel = (value?: string) => configStatusLabel(CONFIG_HOST_STAGE_OPTIONS, value);
export const ansibleRunStatusLabel = (value?: string) => configStatusLabel(CONFIG_ANSIBLE_RUN_STATUS_OPTIONS, value);
export const ansibleRunStatusTag = (value?: string) => configStatusTag(CONFIG_ANSIBLE_RUN_STATUS_OPTIONS, value);
export const varSourceLabel = (value?: string) => configStatusLabel(CONFIG_VAR_SOURCE_OPTIONS, value);
export const varSourceTag = (value?: string) => configStatusTag(CONFIG_VAR_SOURCE_OPTIONS, value);
export const changeActionLabel = (value?: string) => configStatusLabel(CONFIG_CHANGE_ACTION_OPTIONS, value);
export const changeActionTag = (value?: string) => configStatusTag(CONFIG_CHANGE_ACTION_OPTIONS, value);
export const targetTypeLabel = (value?: string) => (value === 'group' ? '分组' : value === 'host' ? '主机' : value || '—');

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

export const formatDuration = (start?: string | null, end?: string | null): string => {
	if (!start) return '—';
	const startTime = dayjs(start);
	if (!startTime.isValid()) return '—';
	const endTime = end ? dayjs(end) : dayjs();
	if (!endTime.isValid()) return '—';
	const seconds = Math.max(0, Math.round(endTime.diff(startTime, 'second', true)));
	if (seconds < 60) return `${seconds} 秒`;
	const minutes = Math.floor(seconds / 60);
	const rest = seconds % 60;
	if (minutes < 60) return rest > 0 ? `${minutes} 分 ${rest} 秒` : `${minutes} 分`;
	const hours = Math.floor(minutes / 60);
	const restMinutes = minutes % 60;
	return restMinutes > 0 ? `${hours} 小时 ${restMinutes} 分` : `${hours} 小时`;
};

export const formatMillis = (ms?: number | null): string => {
	const value = Number(ms || 0);
	if (!value) return '—';
	if (value < 1000) return `${value} ms`;
	const seconds = value / 1000;
	if (seconds < 60) return `${seconds.toFixed(1)} 秒`;
	const minutes = Math.floor(seconds / 60);
	const rest = Math.round(seconds % 60);
	return rest > 0 ? `${minutes} 分 ${rest} 秒` : `${minutes} 分`;
};

/** 将后端可能是 JSON 字符串或已解析对象/数组的字段统一解析 */
export const parseJsonValue = <T = any>(input: any, fallback: T): T => {
	if (input === undefined || input === null || input === '') return fallback;
	if (typeof input === 'string') {
		try {
			return JSON.parse(input) as T;
		} catch (error) {
			return fallback;
		}
	}
	return input as T;
};

export const asArray = <T = any>(input: any): T[] => {
	const value = parseJsonValue<any>(input, []);
	return Array.isArray(value) ? value : [];
};

export const asObject = (input: any): Record<string, any> => {
	const value = parseJsonValue<any>(input, {});
	return value && typeof value === 'object' && !Array.isArray(value) ? value : {};
};

export const prettyJson = (input: any): string => {
	if (input === undefined || input === null || input === '') return '—';
	if (typeof input === 'string') {
		try {
			return JSON.stringify(JSON.parse(input), null, 2);
		} catch (error) {
			return input;
		}
	}
	try {
		return JSON.stringify(input, null, 2);
	} catch (error) {
		return String(input);
	}
};

/** 空串允许；否则必须是 JSON 对象文本 */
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

export const isTruthyFlag = (value: any): boolean => value === true || value === '1' || value === 1 || value === 'true';

export const jsonStringifyArray = (value: any): string => {
	if (typeof value === 'string') return value;
	try {
		return JSON.stringify(Array.isArray(value) ? value : []);
	} catch (error) {
		return '[]';
	}
};

export const jsonStringifyObject = (value: any): string => {
	if (typeof value === 'string') return value;
	try {
		return JSON.stringify(value && typeof value === 'object' ? value : {});
	} catch (error) {
		return '{}';
	}
};

/** 从模板内容中提取 `{{ 变量 }}` 的单段变量名（排除 host.* 与转义的 `\{{`） */
export const extractTemplateVars = (content: string): string[] => {
	const names: string[] = [];
	const pattern = /(^|[^\\])\{\{\s*-?\s*([A-Za-z_][A-Za-z0-9_]*)(\.[A-Za-z_][A-Za-z0-9_]*)*/g;
	let match: RegExpExecArray | null;
	while ((match = pattern.exec(content || '')) !== null) {
		const name = match[2];
		if (!match[3] && !names.includes(name)) names.push(name);
	}
	return names;
};

export function hasConfigPerm(perm: string): boolean {
	const info = useUserInfo().userInfos;
	const perms = info.authBtnList || [];
	return info.username === 'admin' || Number(info.id) === 1 || perms.includes(perm);
}

export const getConfigErrorStatus = (error: any): number => {
	return Number(error?.response?.status || error?.response?.data?.code || 0);
};

export const getConfigErrorMessage = (error: any, fallback: string): string => {
	return error?.response?.data?.msg || error?.response?.data?.message || error?.message || fallback;
};

/** 403/409 统一提示服务端中文原因并触发刷新；400 等由 axios 拦截器提示 */
export function handleConfigActionError(error: any, refresh?: () => void) {
	const status = getConfigErrorStatus(error);
	if (status === 403 || status === 409) {
		ElMessage.closeAll();
		ElMessage.error(getConfigErrorMessage(error, status === 409 ? '数据已被处理或状态已变化，请刷新' : '无权执行该操作'));
		refresh?.();
	}
}

export async function confirmConfigAction(message: string, title = '提示'): Promise<boolean> {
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
