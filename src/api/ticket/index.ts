import request from '/@/utils/request';
import type {
	RowTicketTypeItem,
	TicketTypeOptionType,
	RowTicketFlowType,
	TicketFlowOptionType,
	RowTicketItemType,
	TicketDetailType,
	TicketStatsOverviewType,
	TicketStatsTrendType,
} from '/@/types/views';

export interface TicketApiResult<T = any> {
	code: number;
	msg?: string;
	data?: T;
	total?: number;
	totalPage?: number;
	pageNum?: number;
	pageSize?: number;
}

export interface TicketTypePagePayload {
	pageNum: number;
	pageSize: number;
	keyword?: string;
	enabled?: string;
}

export interface TicketTypePayload {
	id?: number;
	code: string;
	name: string;
	description?: string;
	icon?: string;
	needExecute?: string;
	allowSelfApprove?: string;
	executor?: string;
	execConfig?: string;
	slaHours?: number;
	flowId?: number;
	sort?: number;
	enabled?: string;
	remark?: string;
}

export interface TicketFlowNodePayload {
	name: string;
	approverType: string;
	approverIds: number[];
	approveMode?: string;
}

export interface TicketFlowPagePayload {
	pageNum: number;
	pageSize: number;
	keyword?: string;
	enabled?: string;
}

export interface TicketFlowPayload {
	id?: number;
	name: string;
	description?: string;
	enabled?: string;
	nodes: TicketFlowNodePayload[];
}

export interface TicketTogglePayload {
	id: number;
	enabled: string;
}

export interface TicketIdPayload {
	id: number;
}

export interface TicketMinePagePayload {
	pageNum: number;
	pageSize: number;
	status?: string;
	typeId?: number;
	keyword?: string;
	priority?: string;
	overdue?: string;
}

export interface TicketTodoPagePayload {
	pageNum: number;
	pageSize: number;
	typeId?: number;
	keyword?: string;
	priority?: string;
}

export interface TicketHandledPagePayload {
	pageNum: number;
	pageSize: number;
	typeId?: number;
	status?: string;
	keyword?: string;
}

export interface TicketAllPagePayload {
	pageNum: number;
	pageSize: number;
	status?: string;
	typeId?: number;
	priority?: string;
	keyword?: string;
	applicant?: string;
	overdue?: string;
	startAt?: number;
	endAt?: number;
}

export interface TicketAddPayload {
	typeId: number;
	title: string;
	content?: string;
	priority?: string;
	extra?: string;
	remark?: string;
}

export interface TicketEditPayload {
	id: number;
	typeId: number;
	title: string;
	content?: string;
	priority?: string;
	extra?: string;
}

export interface TicketActionPayload {
	id: number;
	comment?: string;
	result?: string;
}

export interface TicketCommentAddPayload {
	ticketId: number;
	content: string;
}

export interface TicketStatsPayload {
	startAt?: number;
	endAt?: number;
	typeId?: number;
}

const post = <T = any>(url: string, data: object = {}): Promise<TicketApiResult<T>> => {
	return request({ url, method: 'post', data }) as unknown as Promise<TicketApiResult<T>>;
};

/**
 * 工单 / 审批流程模块 API（全部为静态 POST 接口，ID 走请求体）
 * 与 ops-go/routers/ticket_router.go 的 32 个接口一一对应。
 */
export function useTicketApi() {
	return {
		// 工单类型（6）
		getTypePage: (data: TicketTypePagePayload) => post<RowTicketTypeItem[]>('/api/ticket/type/page', data),
		addType: (data: TicketTypePayload) => post<{ id: number }>('/api/ticket/type/add', data),
		editType: (data: TicketTypePayload) => post<void>('/api/ticket/type/edit', data),
		deleteType: (data: TicketIdPayload) => post<void>('/api/ticket/type/delete', data),
		toggleType: (data: TicketTogglePayload) => post<void>('/api/ticket/type/toggle', data),
		getTypeOptions: (data: object = {}) => post<TicketTypeOptionType[]>('/api/ticket/type/options', data),

		// 审批流程（6）
		getFlowPage: (data: TicketFlowPagePayload) => post<RowTicketFlowType[]>('/api/ticket/flow/page', data),
		addFlow: (data: TicketFlowPayload) => post<{ id: number }>('/api/ticket/flow/add', data),
		editFlow: (data: TicketFlowPayload) => post<void>('/api/ticket/flow/edit', data),
		deleteFlow: (data: TicketIdPayload) => post<void>('/api/ticket/flow/delete', data),
		toggleFlow: (data: TicketTogglePayload) => post<void>('/api/ticket/flow/toggle', data),
		getFlowOptions: (data: object = {}) => post<TicketFlowOptionType[]>('/api/ticket/flow/options', data),

		// 工单列表（4）
		getMinePage: (data: TicketMinePagePayload) => post<RowTicketItemType[]>('/api/ticket/mine/page', data),
		getTodoPage: (data: TicketTodoPagePayload) => post<RowTicketItemType[]>('/api/ticket/todo/page', data),
		getHandledPage: (data: TicketHandledPagePayload) => post<RowTicketItemType[]>('/api/ticket/handled/page', data),
		getAllPage: (data: TicketAllPagePayload) => post<RowTicketItemType[]>('/api/ticket/all/page', data),

		// 工单增删改与状态动作（11）
		addTicket: (data: TicketAddPayload) => post<{ id: number; ticketNo: string }>('/api/ticket/add', data),
		editTicket: (data: TicketEditPayload) => post<void>('/api/ticket/edit', data),
		deleteTicket: (data: TicketIdPayload) => post<void>('/api/ticket/delete', data),
		submitTicket: (data: TicketIdPayload) => post<void>('/api/ticket/submit', data),
		withdrawTicket: (data: TicketActionPayload) => post<void>('/api/ticket/withdraw', data),
		cancelTicket: (data: TicketActionPayload) => post<void>('/api/ticket/cancel', data),
		startExecuteTicket: (data: TicketIdPayload) => post<void>('/api/ticket/start-execute', data),
		completeTicket: (data: TicketActionPayload) => post<void>('/api/ticket/complete', data),
		closeTicket: (data: TicketActionPayload) => post<void>('/api/ticket/close', data),
		approveTicket: (data: TicketActionPayload) => post<void>('/api/ticket/approve', data),
		rejectTicket: (data: TicketActionPayload) => post<void>('/api/ticket/reject', data),

		// 详情（1）
		getTicketDetail: (data: TicketIdPayload) => post<TicketDetailType>('/api/ticket/detail', data),

		// 评论（2）
		addComment: (data: TicketCommentAddPayload) => post<{ id: number }>('/api/ticket/comment/add', data),
		deleteComment: (data: TicketIdPayload) => post<void>('/api/ticket/comment/delete', data),

		// 统计（2）
		getStatsOverview: (data: TicketStatsPayload) => post<TicketStatsOverviewType>('/api/ticket/stats/overview', data),
		getStatsTrend: (data: TicketStatsPayload) => post<TicketStatsTrendType>('/api/ticket/stats/trend', data),
	};
}
