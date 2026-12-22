import { de } from "element-plus/es/locale";

/**
 * views personal
 */
type NewInfo = {
	title: string;
	date: string;
	link: string;
};
type Recommend = {
	title: string;
	msg: string;
	icon: string;
	bg: string;
	iconColor: string;
};
declare type PersonalState = {
	personalForm: {
		id: number;
		nickname: string;
		email: string;
		phone: string;
		sex: string;
	};
	passwordForm: {
		oldPassword: string;
		newPassword: string;
		confirmPassword: string;
	};
};

declare type RowLogType = {
	id: number;
	method: string;
	requestUri: string;
	params: string;
	resp: string;
	ipAddr: string;
	statusCode: string;
	costTimeMs: number;
	createAt: string;
	updatedAt: string;
	createBy: string;
	updateBy: string;
	remark: string;
};


declare interface SysLogTableType extends TableType {
	data: RowLogType[];
}

declare interface SysLogState {
	tableData: SysLogTableType;
}

/**
 * views system
 */
// role
declare interface RowRoleType {
	id: number;
	name: string;
	status: string;
	remark: string;
	orderNum: number;
	createdAt: string;
	menuIds: number[];
}

interface SysRoleTableType extends TableType {
	data: RowRoleType[];
}

declare interface SysRoleState {
	tableData: SysRoleTableType;
}

declare type TreeType = {
	id: number;
	label: string;
	children?: TreeType[];
};

declare interface RoleAuthUserState {
	tableData: SysUserTableType;
}

// user
declare type RowUserType<T = any> = {
	id: number;
	userName: string;
	nickname: string;
	roleNames: string;
	roleIds: number[];
	deptId: number;
	phone: string;
	email: string;
	sex: number | string;
	password: string;
	status: string;
	remark: string;
	createAt: T;
	deptIds: number[];
};

interface SysUserTableType extends TableType {
	data: RowUserType[];
}

declare interface SysUserState {
	tableData: SysUserTableType;
}

declare type DeptTreeType = {
	id: number; // 部门ID
	name: string;
	parentId: number; // 父部门ID
	orderNum: number;
	createAt: string;
	status: boolean;
	remark: string;
	children?: DeptTreeType[];
};

// dept
declare interface RowDeptType extends DeptTreeType {
	ids: number[], // 部门ID
	name: '', // 部门名称
	orderNum: 0, // 排序
	status: true, // 部门状态
	remark: '', // 部门描述
}

interface SysDeptTableType extends TableType {
	data: DeptTreeType[];
}

declare interface SysDeptState {
	tableData: SysDeptTableType;
}

// instance
declare type RowInstanceType <T = any> = {
	id: number;
	name: string;
	deptId: number;
	deptName: string;
	cpu: number;
	memMb: number;
	diskGb: number;
	spec: string;
	status: string;
	onlineStatus: string;
	os: string;
	ip: string;
	createAt: string;
	updateAt: string;
	createBy: string;
	updateBy: string;
	remark: string;
	bindingKeys: T[];
};

declare type InstanceStatusItem = {
	id: number;
	status: string;
};

declare interface InstanceTableType extends TableType {
	data: RowInstanceType[];
};

declare interface InstanceState {
	tableData: InstanceTableType;
};

// keys
declare type RowKeyType <T = any> = {
	id: number;
	name: string;
	user: string;
	credentials: string;
	protocol: string;
	port: number;
	type: number;
	status: string;
	createdAt: string;
	updatedAt: string;
	createBy: string;
	updateBy: string;
	remark: string;
};

declare type KeyStatusItem = {
	id: number;
	status: string;
};

declare interface KeyTableType extends TableType {
	data: RowKeyType[];
};

declare interface KeyState {
	tableData: KeyTableType;
};

// Groups
declare type RowGroupType <T = any> = {
	id: number;
	name: string;
	parentId: number;
};
declare interface GroupTableType extends TableType {
	data: RowGroupType[];
}

declare interface GroupState {
	tableData: GroupTableType;
}

// Terminal Record
declare type RowRecordType = {
	id: number;
	instanceId: number;
	instanceName: string;
	instanceIp: string;
	keyId: number;
	username: string;
	startTime: string;
	endTime: string;
	duration: number;
	filePath: string;
	fileSize: number;
	createdAt: string;
	createdBy: string;
	remark: string;
};

declare type TerminalRecordFrame = {
	time: number;
	data: string;
};

declare interface RecordTableType extends TableType {
	data: RowRecordType[];
}

declare interface RecordState {
	tableData: RecordTableType;
}

// Monitor 监控告警
declare type RowMonitorTargetType = {
	id: number;
	instanceId: number;
	instanceName: string;
	instanceIp: string;
	keyId: number;
	enabled: string;
	intervalSec: number;
	timeoutSec: number;
	lastCollectAt: string | null;
	lastStatus: number;
	lastError: string;
	createBy: string;
	updateBy: string;
	remark: string;
	createdAt: string;
	updatedAt: string;
};

declare interface MonitorTargetTableType extends TableType {
	data: RowMonitorTargetType[];
}

declare interface MonitorTargetState {
	tableData: MonitorTargetTableType;
}

declare type RowMonitorRuleType = {
	id: number;
	name: string;
	metric: string;
	promQl: string;
	operator: string;
	threshold: number;
	severity: number;
	forSec: number;
	cooldownSec: number;
	silenceUntil: number;
	muted: string;
	channelIds: string;
	enabled: string;
	createBy: string;
	updateBy: string;
	remark: string;
	createdAt: string;
	updatedAt: string;
};

declare interface MonitorRuleTableType extends TableType {
	data: RowMonitorRuleType[];
}

declare interface MonitorRuleState {
	tableData: MonitorRuleTableType;
}

declare type RowMonitorGroupRuleType = {
	id: number;
	name: string;
	logic: string;
	ruleIds: string;
	severity: number;
	forSec: number;
	cooldownSec: number;
	silenceUntil: number;
	muted: string;
	channelIds: string;
	enabled: string;
	createBy: string;
	updateBy: string;
	remark: string;
	createdAt: string;
	updatedAt: string;
};

declare interface MonitorGroupRuleTableType extends TableType {
	data: RowMonitorGroupRuleType[];
}

declare interface MonitorGroupRuleState {
	tableData: MonitorGroupRuleTableType;
}

declare type MonitorGroupRuleTestResultType = {
	logic: string;
	matched: number;
	hit: number;
	hitInstances: string[];
	childNames: string[];
	message: string;
};

declare type RowDbInstanceType = {
	id: number;
	name: string;
	type: string;
	host: string;
	port: number;
	database: string;
	username: string;
	options: string;
	enabled: string;
	status: string;
	lastCheckAt: number;
	createBy: string;
	updateBy: string;
	remark: string;
	createdAt: string;
	updatedAt: string;
};

declare interface DbInstanceState {
	tableData: TableType & { data: RowDbInstanceType[] };
}

declare type RowDbQueryLogType = {
	id: number;
	instanceId: number;
	instanceName: string;
	dbType: string;
	sqlText: string;
	rowsCount: number;
	durationMs: number;
	success: string;
	errorMessage: string;
	operator: string;
	allowWrite: string;
	createdAt: string;
};

declare type DbQueryResultType = {
	columns: string[];
	rows: Record<string, any>[];
	durMs: number;
	message: string;
	database?: string;
	databaseType?: string;
};

declare type RowDbBackupPolicyType = {
	id: number;
	instanceId: number;
	intervalSec: number;
	retainDays: number;
	enabled: string;
	lastRunAt: number;
	remark: string;
	createdAt: string;
};

declare type RowDbBackupRecordType = {
	id: number;
	instanceId: number;
	instanceName: string;
	dbType: string;
	fileName: string;
	filePath: string;
	sizeBytes: number;
	status: string;
	durationMs: number;
	errorMessage: string;
	operator: string;
	createdAt: string;
};

declare type RowDbMetricType = {
	id: number;
	instanceId: number;
	connections: number;
	qps: number;
	slowQueries: number;
	replDelaySec: number;
	role: string;
	status: string;
	errorMessage: string;
	createdAt: string;
};

declare type RowMonitorNotifyLogType = {
	id: number;
	eventId: number;
	ruleId: number;
	channelId: number;
	channelName: string;
	recovered: number;
	payload: string;
	statusCode: number;
	responseBody: string;
	attempt: number;
	success: number;
	errorMsg: string;
	createdAt: string;
};

declare type RowMonitorEventType = {
	id: number;
	ruleId: number;
	ruleName: string;
	fingerprint: string;
	instanceIp: string;
	labels: string;
	value: number;
	threshold: number;
	severity: number;
	status: number;
	pendingSince: string | null;
	firedAt: string | null;
	resolvedAt: string | null;
	lastNotifyAt: string | null;
	notifyCount: number;
	suppressed: number;
	summary: string;
	createdAt: string;
	updatedAt: string;
	lastNotify: RowMonitorNotifyLogType | null;
};

declare interface MonitorEventTableType extends TableType {
	data: RowMonitorEventType[];
}

declare interface MonitorEventState {
	tableData: MonitorEventTableType;
}

declare type RowMonitorChannelType = {
	id: number;
	name: string;
	type: number;
	url: string;
	secret: string;
	headers: string;
	enabled: string;
	createBy: string;
	updateBy: string;
	remark: string;
	createdAt: string;
	updatedAt: string;
};

declare interface MonitorChannelTableType extends TableType {
	data: RowMonitorChannelType[];
}

declare interface MonitorChannelState {
	tableData: MonitorChannelTableType;
}

declare type MonitorMetricPoint = {
	timestamp: number;
	value: number;
};

declare type MonitorMetricSeries = {
	metric: string;
	name: string;
	labels: Record<string, string>;
	points: MonitorMetricPoint[];
};

declare type MonitorHostSnapshotType = {
	instance: string;
	metrics: MonitorMetricSeries[];
	missing: boolean;
	message: string;
};

declare type MonitorDatasourceStatusType = {
	prometheusUrl: string;
	pushgatewayUrl: string;
	prometheusReady: boolean;
	pushgatewayReady: boolean;
	targetCount: number;
	enabledTargetCount: number;
	ruleCount: number;
	firingCount: number;
	metricNames: string[];
	message: string;
};

declare type MonitorOverviewType = {
	firing: number;
	pending: number;
	collectFailed: number;
	enabledTargets: number;
};

declare type MonitorRuleTestResultType = {
	expression: string;
	matched: number;
	hit: number;
	values: number[];
	message: string;
};

declare type RowCmdbTagType = {
	id: number;
	name: string;
	color: string;
	remark: string;
	createBy: string;
	createdAt: string;
	updatedAt: string;
};

declare type RowCmdbAssetType = {
	id: number;
	modelType: string;
	name: string;
	sn: string;
	ip: string;
	status: number;
	owner: string;
	provider: string;
	location: string;
	expiredAt: string | null;
	attrs: string;
	source: string;
	instanceId: number;
	remark: string;
	createBy: string;
	createdAt: string;
	updatedAt: string;
	tags?: RowCmdbTagType[];
};

declare type RowCmdbRelationType = {
	id: number;
	sourceId: number;
	sourceName: string;
	targetId: number;
	targetName: string;
	relationType: string;
	remark: string;
};

declare type RowCmdbChangeLogType = {
	id: number;
	assetId: number;
	action: string;
	detail: string;
	createBy: string;
	createdAt: string;
};

declare type CmdbGraphNode = {
	id: number;
	name: string;
	modelType: string;
	status: number;
};

declare type CmdbGraphEdge = {
	source: number;
	target: number;
	type: string;
	sourceName?: string;
	targetName?: string;
};

declare type CmdbGraphDataType = {
	nodes: CmdbGraphNode[];
	edges: CmdbGraphEdge[];
	truncated: boolean;
};

declare type RowCmdbSubnetType = {
	id: number;
	name: string;
	cidr: string;
	gateway: string;
	vlan: string;
	remark: string;
	createBy: string;
	createdAt: string;
	updatedAt: string;
};

declare type CmdbSubnetUsageType = {
	ip: string;
	kind: string;
	id: number;
	name: string;
	owner: string;
	status: string;
	location: string;
};

declare type CmdbUsageResultType = {
	capacity: number;
	used: number;
	usage: CmdbSubnetUsageType[];
};

// 证书/域名到期告警
declare type RowCmdbCertRuleType = {
	id: number;
	name: string;
	modelTypes: string;
	warningDays: number;
	severity: number;
	cooldownSec: number;
	silenceUntil: number;
	muted: string;
	channelIds: string;
	enabled: string;
	remark: string;
	createBy: string;
	createdAt: string;
	updatedAt: string;
};

declare type RowCertIssueTaskType = {
	id: number;
	domains: string;
	provider: string;
	email: string;
	status: string;
	certPath: string;
	keyPath: string;
	notBefore: number;
	expiredAt: number;
	error: string;
	assetId: number;
	createdAt: string;
};

declare type RowCertDeployTaskType = {
	id: number;
	assetId: number;
	targetInstanceId: number;
	certPath: string;
	keyPath: string;
	remoteCertPath: string;
	remoteKeyPath: string;
	reloadCommand: string;
	previewCommands: string;
	status: string;
	operator: string;
	error: string;
	createdAt: string;
};

declare type RowCmdbDiscoveryTaskType = {
	id: number;
	source: string;
	targetConfig: string;
	status: string;
	foundCount: number;
	startedAt: number;
	finishedAt: number;
	error: string;
	createBy: string;
	remark: string;
	createdAt: string;
};

declare type RowCmdbDiscoveryResultType = {
	id: number;
	taskId: number;
	ip: string;
	modelType: string;
	name: string;
	status: string;
	detail: string;
	assetId: number;
	createdAt: string;
};

declare type RowCmdbCertExpiringType = {
	id: number;
	name: string;
	sn: string;
	ip: string;
	modelType: string;
	status: number;
	owner: string;
	expiredAt: string | null;
	remaining: number;
	level: number;
	levelText: string;
};

// Logs 日志中心
declare type RowLogSourceType = {
	id: number;
	name: string;
	instanceId: number;
	instanceName: string;
	instanceIp: string;
	keyId: number;
	path: string;
	job: string;
	source: string;
	labels: string;
	levelRegex: string;
	enabled: string;
	intervalSec: number;
	timeoutSec: number;
	maxBytes: number;
	backBytes: number;
	lastInode: number;
	lastPos: number;
	lastFile: string;
	lastLines: number;
	lastDrop: number;
	lastCollectAt: string | null;
	lastStatus: number;
	lastError: string;
	createBy: string;
	updateBy: string;
	remark: string;
	createdAt: string;
	updatedAt: string;
};

declare interface LogSourceTableType extends TableType {
	data: RowLogSourceType[];
}

declare interface LogSourceState {
	tableData: LogSourceTableType;
}

declare type RowLogAlertRuleType = {
	id: number;
	name: string;
	selector: string;
	host: string;
	source: string;
	keyword: string;
	level: string;
	windowSec: number;
	threshold: number;
	severity: number;
	cooldownSec: number;
	silenceUntil: number;
	muted: string;
	channelIds: string;
	groupByHost: string;
	enabled: string;
	createBy: string;
	updateBy: string;
	remark: string;
	createdAt: string;
	updatedAt: string;
};

declare interface LogAlertRuleTableType extends TableType {
	data: RowLogAlertRuleType[];
}

declare interface LogAlertRuleState {
	tableData: LogAlertRuleTableType;
}

declare type LogLineType = {
	timestamp: string;
	line: string;
	labels: Record<string, string>;
};

declare type LogHistogramPointType = {
	timestamp: number;
	value: number;
};

declare type LogDatasourceStatusType = {
	available: boolean;
	url: string;
};

declare type LogAlertTestSampleType = {
	labels: Record<string, string>;
	value: number;
	timestamp: string;
};

declare type LogAlertTestResultType = {
	logql: string;
	samples: LogAlertTestSampleType[];
	hit: boolean;
};

declare type RowLoginLogType = {
	id: number;
	userName: string;
	userId: number;
	result: number;
	reason: string;
	pwdLength: number;
	pwdFlags: string;
	ipAddr: string;
	location: string;
	userAgent: string;
	browser: string;
	os: string;
	platform: string;
	deptId: number;
	createdAt: string;
};

declare interface LoginLogTableType extends TableType {
	data: RowLoginLogType[];
}

declare interface LoginLogState {
	tableData: LoginLogTableType;
}

declare type LogTopItemType = {
	name: string;
	count: number;
};

declare type LoginTrendPointType = {
	date: string;
	success: number;
	fail: number;
};

declare type LoginOverviewType = {
	days: number;
	total: number;
	success: number;
	fail: number;
	pending: number;
	successRate: number;
	trend: LoginTrendPointType[];
	failUsers: LogTopItemType[];
	failIps: LogTopItemType[];
	activeUsers: LogTopItemType[];
	suspicious: LogTopItemType[];
};

declare type RowAuditLogType = {
	id: number;
	deptId: number;
	createUser: string;
	method: string;
	requestUri: string;
	params: string;
	resp: string;
	ipAddr: string;
	statusCode: string;
	costTimeMs: number;
	operModule: string;
	operType: string;
	sensitive: string;
	bizCode: string;
	bizMsg: string;
	userAgent: string;
	operateAt: string;
	remark: string;
	createdAt: string;
};

declare interface AuditLogTableType extends TableType {
	data: RowAuditLogType[];
}

declare interface AuditLogState {
	tableData: AuditLogTableType;
}

declare type AuditSlowApiType = {
	requestUri: string;
	cnt: number;
	avgCostMs: number;
	maxCostMs: number;
};

declare type AuditOverviewType = {
	hours: number;
	total: number;
	fail: number;
	sensitive: number;
	modules: LogTopItemType[];
	operators: LogTopItemType[];
	sensitiveOps: LogTopItemType[];
	slowApis: AuditSlowApiType[];
};

/**
 * views ticket
 */
declare type RowTicketTypeItem = {
	id: number;
	code: string;
	name: string;
	description: string;
	icon: string;
	needExecute: string;
	allowSelfApprove: string;
	executor: string;
	execConfig: string;
	slaHours: number;
	flowId: number;
	flowName: string;
	sort: number;
	enabled: string;
	builtin: string;
	remark: string;
	createdAt: string;
	updatedAt: string;
};

declare type TicketTypeOptionType = {
	id: number;
	code: string;
	name: string;
	needExecute: string;
	allowSelfApprove: string;
	slaHours: number;
	flowId: number;
	flowName: string;
};

declare type TicketFlowNodeType = {
	id: number;
	seq: number;
	name: string;
	approverType: string;
	approverIds: number[];
	approverNames: string[];
	approveMode: string;
};

declare type RowTicketFlowType = {
	id: number;
	name: string;
	description: string;
	enabled: string;
	nodes: TicketFlowNodeType[];
	createdAt: string;
	updatedAt: string;
};

declare type TicketFlowOptionType = {
	id: number;
	name: string;
};

declare type RowTicketItemType = {
	id: number;
	ticketNo: string;
	typeId: number;
	typeName: string;
	title: string;
	priority: string;
	status: string;
	applicantId: number;
	applicantName: string;
	currentNodeId: number;
	currentNodeSeq: number;
	currentNodeName: string;
	round: number;
	flowName: string;
	submittedAt: string | null;
	approvedAt: string | null;
	execStartedAt: string | null;
	completedAt: string | null;
	dueAt: string | null;
	overdue: boolean;
	overdueCompleted: boolean;
	needExecute: string;
	allowSelfApprove: string;
	createdAt: string;
	updatedAt: string;
};

declare type TicketNodeInfoType = {
	id: number;
	round: number;
	seq: number;
	name: string;
	status: string;
	approveMode: string;
	approverType: string;
	approverIds: number[];
	approverNames: string[];
	approverId: number;
	approverName: string;
	comment: string;
	actedAt: string | null;
};

declare type TicketTimelineItemType = {
	kind: string;
	id?: number;
	action?: string;
	fromStatus?: string;
	toStatus?: string;
	nodeName?: string;
	operatorId?: number;
	operatorName?: string;
	comment?: string;
	userId?: number;
	userName?: string;
	content?: string;
	createdAt: string;
};

declare type TicketActionsType = {
	canEdit: boolean;
	canDelete: boolean;
	canSubmit: boolean;
	canWithdraw: boolean;
	canCancel: boolean;
	canApprove: boolean;
	canReject: boolean;
	canStartExecute: boolean;
	canComplete: boolean;
	canClose: boolean;
	canComment: boolean;
	canDeleteComment: boolean;
};

declare type TicketDetailType = RowTicketItemType & {
	content: string;
	extra: string;
	remark: string;
	result: string;
	bizType: string;
	bizId: string;
	slaHours: number;
	needExecute: string;
	allowSelfApprove: string;
	closedAt: string | null;
	cancelledAt: string | null;
	currentNode: TicketNodeInfoType | null;
	nodes: TicketNodeInfoType[];
	timeline: TicketTimelineItemType[];
	timelineTruncated: boolean;
	actions: TicketActionsType;
};

declare type TicketStatusCountType = {
	status: string;
	count: number;
};

declare type TicketTypeStatType = {
	typeId: number;
	typeName: string;
	count: number;
	overdueCount: number;
	avgApproveHours: number;
	avgHandleHours: number;
};

declare type TicketStatsOverviewType = {
	total: number;
	openCount: number;
	completedCount: number;
	rejectedCount: number;
	cancelledCount: number;
	closedCount: number;
	overdueOpenCount: number;
	overdueCompletedCount: number;
	avgApproveHours: number;
	avgHandleHours: number;
	byStatus: TicketStatusCountType[];
	byType: TicketTypeStatType[];
};

declare type TicketStatsTrendType = {
	days: string[];
	created: number[];
	completed: number[];
};

declare interface TicketTypeTableType extends TableType {
	data: RowTicketTypeItem[];
}

declare interface TicketFlowTableType extends TableType {
	data: RowTicketFlowType[];
}

declare interface TicketListTableType extends TableType {
	data: RowTicketItemType[];
}

/**
 * views config
 */
declare type ConfigTargetHostType = {
	id: number;
	name: string;
	ip: string;
	os: string;
	groupIds: number[];
};

declare type ConfigTargetGroupType = {
	id: number;
	name: string;
	parentId: number;
};

declare type ConfigTargetOptionsType = {
	hosts: ConfigTargetHostType[];
	groups: ConfigTargetGroupType[];
};

declare type ConfigHostOptionType = ConfigTargetHostType;

declare type ConfigAnsibleStatusType = {
	available: boolean;
	binaryPath: string;
	version: string;
	message: string;
	checkedAt: string;
};

declare type RowConfigTemplateType = {
	id: number;
	name: string;
	category: string;
	description: string;
	enabled: string;
	publishedVersionId: number;
	publishedVersionNo: number;
	publishedAt: string | null;
	publishedBy: string;
	versionCount: number;
	updatedAt: string;
};

declare type ConfigVariableDefType = {
	name: string;
	type: string;
	required: boolean;
	sensitive: boolean;
	defaultValue: string;
	description: string;
};

declare type ConfigTemplateVersionType = {
	id: number;
	versionNo: number;
	content: string;
	variableDefs: string | ConfigVariableDefType[];
	remark: string;
	createdBy: string;
	createdAt: string;
};

declare type ConfigTemplateDetailType = {
	template: RowConfigTemplateType;
	version: ConfigTemplateVersionType | null;
	latestVersionNo: number;
	publishedVersionId: number;
};

declare type ConfigVersionItemType = {
	id: number;
	versionNo: number;
	remark: string;
	createdBy: string;
	createdAt: string;
	published: boolean | string;
};

declare type ConfigVersionDiffVariableType = {
	name: string;
	change: string;
	from: any;
	to: any;
};

declare type ConfigVersionDiffType = {
	from: { versionId: number; versionNo: number };
	to: { versionId: number; versionNo: number };
	content: { unified: string; added: number; removed: number; changed: number };
	variables: ConfigVersionDiffVariableType[];
};

declare type ConfigRenderVariableType = {
	name: string;
	type?: string;
	required?: boolean;
	sensitive: boolean;
	source: string;
	value: string;
	defaultValue?: string;
	used?: boolean;
};

declare type ConfigRenderPreviewType = {
	rendered: string;
	masked: boolean;
	variables: ConfigRenderVariableType[];
	errors: string[];
	warnings: string[];
};

declare type RowConfigVarSetType = {
	id: number;
	name: string;
	description: string;
	enabled: string;
	varCount: number;
	sensitiveCount: number;
	updatedAt: string;
};

declare type ConfigVarSetVarType = {
	name: string;
	value: string;
	sensitive: boolean;
	hasValue?: boolean;
};

declare type ConfigVarSetDetailType = {
	id: number;
	name: string;
	description: string;
	enabled: string;
	vars: ConfigVarSetVarType[];
};

declare type ConfigVarSetOptionType = {
	id: number;
	name: string;
	varNames: string[];
};

declare type RowConfigBindingType = {
	id: number;
	name: string;
	templateId: number;
	templateName: string;
	varSetId: number;
	varSetName: string;
	targetType: string;
	targetCount: number;
	remotePath: string;
	validateCmd: string;
	reloadCmd: string;
	useSudo: string;
	enabled: string;
	updatedAt: string;
	backupEnabled?: string;
	templateVersionNo?: number;
	templateEnabled?: string;
};

declare type ConfigBindingDetailType = {
	id: number;
	name: string;
	templateId: number;
	templateName: string;
	varSetId: number;
	varSetName: string;
	targetType: string;
	targetIds?: string;
	targetCount?: number;
	remotePath: string;
	fileMode: string;
	fileOwner: string;
	fileGroup: string;
	useSudo: string;
	backupEnabled: string;
	backupKeep: number;
	validateCmd: string;
	reloadCmd: string;
	timeout: number;
	description: string;
	enabled: string;
	updatedAt?: string;
	targets: { type: string; id: number; name: string; ip?: string }[];
	targetHosts: { id: number; name: string; ip: string }[];
};

declare type ConfigDeployCommandType = {
	step: string;
	title: string;
	command: string;
};

declare type ConfigDeployPreviewHostType = {
	instanceId: number;
	instanceName: string;
	instanceIp: string;
	keyId: number;
	keyName: string;
	renderedPreview: string;
	varsSnapshot: ConfigRenderVariableType[] | string;
	commandsPreview: ConfigDeployCommandType[] | string;
};

declare type ConfigDeployPreviewType = {
	taskId: number;
	hosts: ConfigDeployPreviewHostType[];
	vars: ConfigRenderVariableType[];
};

declare type RowConfigDeployTaskType = {
	id: number;
	taskNo: string;
	action: string;
	sourceTaskId: number;
	bindingId: number;
	templateId: number;
	templateName: string;
	templateVersionNo: number;
	status: string;
	totalHosts: number;
	successHosts: number;
	failHosts: number;
	rollbackStarted: string;
	ticketId: number;
	operatorName: string;
	createdAt: string;
	startedAt: string | null;
	finishedAt: string | null;
};

declare type ConfigDeployHostType = {
	instanceId: number;
	instanceName: string;
	instanceIp: string;
	port: number;
	keyName: string;
	status: string;
	stage: string;
	renderedPreview: string;
	commandsPreview: ConfigDeployCommandType[] | string;
	varsSnapshot: ConfigRenderVariableType[] | string;
	backupPath: string;
	hadOriginal: string;
	rolledBack: string;
	rollbackError: string;
	error: string;
	output: string;
	durationMs: number;
	startedAt: string | null;
	finishedAt: string | null;
};

declare type ConfigDeployDetailType = RowConfigDeployTaskType & {
	specSnapshot: string | Record<string, any>;
	varsSnapshot: ConfigRenderVariableType[] | string;
	error: string;
	hosts: ConfigDeployHostType[];
};

declare type RowAnsiblePlaybookType = {
	id: number;
	name: string;
	description: string;
	enabled: string;
	publishedVersionId: number;
	publishedVersionNo: number;
	publishedAt: string | null;
	publishedBy: string;
	versionCount: number;
	updatedAt: string;
};

declare type AnsibleTemplateVersionType = {
	id: number;
	versionNo: number;
	content: string;
	defaultVars: string | Record<string, any>;
	remark: string;
	createdBy: string;
	createdAt: string;
};

declare type AnsibleDetailType = {
	playbook: RowAnsiblePlaybookType;
	version: AnsibleTemplateVersionType | null;
	latestVersionNo: number;
	publishedVersionId: number;
};

declare type AnsibleExecutePreviewType = {
	ansibleAvailable: boolean;
	binaryPath: string;
	version: string;
	command: string;
	playbook: { versionId: number; versionNo: number; contentHash: string };
	playbookContent: string;
	inventory: { instanceId: number; alias: string; name: string; ip: string; port: number; user: string; authType: string }[];
	vars: ConfigRenderVariableType[];
	checkMode: boolean;
	warnings: string[];
};

declare type RowAnsibleRunType = {
	id: number;
	runNo: string;
	playbookId: number;
	playbookName: string;
	versionNo: number;
	checkMode: string;
	targetCount: number;
	varSetId: number;
	timeout: number;
	status: string;
	exitCode: number;
	outputTruncated: string;
	ticketId: number;
	operatorName: string;
	startedAt: string | null;
	finishedAt: string | null;
	createdAt: string;
};

declare type AnsibleRunHostSummaryType = {
	host: string;
	ok: number;
	changed: number;
	unreachable: number;
	failed: number;
	skipped: number;
};

declare type AnsibleRunTargetType = {
	type: string;
	id: number;
	name: string;
	ip?: string;
};

declare type AnsibleRunDetailType = RowAnsibleRunType & {
	playbookVersionId: number;
	targetType: string;
	targetCount: number;
	targetIds: string;
	extraVars: string | Record<string, any>;
	varsSnapshot: string | ConfigRenderVariableType[];
	output: string;
	hostSummary: string | AnsibleRunHostSummaryType[];
	error: string;
	operatorId: number;
	targetSummary: AnsibleRunTargetType[];
};

declare interface ConfigTemplateTableType extends TableType {
	data: RowConfigTemplateType[];
}

declare interface ConfigVarSetTableType extends TableType {
	data: RowConfigVarSetType[];
}

declare interface ConfigBindingTableType extends TableType {
	data: RowConfigBindingType[];
}

declare interface ConfigDeployTableType extends TableType {
	data: RowConfigDeployTaskType[];
}

declare interface ConfigAnsibleTableType extends TableType {
	data: RowAnsiblePlaybookType[];
}

declare interface ConfigAnsibleRunTableType extends TableType {
	data: RowAnsibleRunType[];
}
