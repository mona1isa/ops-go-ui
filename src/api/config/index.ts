import request from '/@/utils/request';
import type {
	ConfigTargetOptionsType,
	ConfigAnsibleStatusType,
	RowConfigTemplateType,
	ConfigTemplateDetailType,
	ConfigVersionItemType,
	ConfigVersionDiffType,
	ConfigRenderPreviewType,
	RowConfigVarSetType,
	ConfigVarSetDetailType,
	ConfigVarSetOptionType,
	RowConfigBindingType,
	ConfigBindingDetailType,
	ConfigDeployPreviewType,
	RowConfigDeployTaskType,
	ConfigDeployDetailType,
	RowAnsiblePlaybookType,
	AnsibleDetailType,
	AnsibleExecutePreviewType,
	RowAnsibleRunType,
	AnsibleRunDetailType,
} from '/@/types/views';

export interface ConfigApiResult<T = any> {
	code: number;
	msg?: string;
	data?: T;
	total?: number;
	totalPage?: number;
	pageNum?: number;
	pageSize?: number;
}

export interface ConfigTargetOptionsPayload {
	keyword?: string;
}

export interface ConfigPagePayload {
	pageNum: number;
	pageSize: number;
	keyword?: string;
	enabled?: string;
}

export interface ConfigTemplatePagePayload extends ConfigPagePayload {
	category?: string;
}

export interface ConfigTemplateAddPayload {
	name: string;
	category: string;
	description: string;
	enabled: string;
	content: string;
	variableDefs: string;
	remark: string;
}

export interface ConfigTemplateEditPayload {
	id: number;
	name: string;
	category: string;
	description: string;
	enabled: string;
}

export interface ConfigIdPayload {
	id: number;
}

export interface ConfigTemplateDetailPayload {
	id: number;
	versionId?: number;
}

export interface ConfigTemplateVersionSavePayload {
	templateId: number;
	content: string;
	variableDefs: string;
	remark: string;
}

export interface ConfigTemplateVersionListPayload {
	templateId: number;
}

export interface ConfigTemplateVersionDetailPayload {
	templateId: number;
	versionId: number;
}

export interface ConfigTemplateDiffPayload {
	templateId: number;
	fromVersionId: number;
	toVersionId: number;
}

export interface ConfigTemplatePublishPayload {
	templateId: number;
	versionId: number;
	remark?: string;
}

export interface ConfigTemplateRenderPreviewPayload {
	templateId?: number;
	versionId?: number;
	content?: string;
	variableDefs?: string;
	varSetId?: number;
	overrides?: Record<string, string>;
	hostId?: number;
}

export interface ConfigVarSetAddPayload {
	name: string;
	description: string;
	enabled: string;
	vars: { name: string; value: string; sensitive: boolean }[];
}

export interface ConfigVarSetEditPayload extends ConfigVarSetAddPayload {
	id: number;
}

export interface ConfigTogglePayload {
	id: number;
	enabled: string;
}

export interface ConfigBindingPagePayload extends ConfigPagePayload {
	templateId?: number;
}

export interface ConfigBindingAddPayload {
	name: string;
	templateId: number;
	varSetId: number;
	targetType: string;
	targetIds: number[];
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
}

export interface ConfigBindingEditPayload extends ConfigBindingAddPayload {
	id: number;
}

export interface ConfigDeployPreviewPayload {
	bindingId?: number;
	templateId?: number;
	varSetId?: number;
	targetType?: string;
	targetIds?: number[];
	remotePath?: string;
	fileMode?: string;
	fileOwner?: string;
	fileGroup?: string;
	useSudo?: string;
	backupEnabled?: string;
	backupKeep?: number;
	validateCmd?: string;
	reloadCmd?: string;
	timeout?: number;
	overrides?: Record<string, string>;
	ticketId?: number;
}

export interface ConfigDeployPagePayload {
	pageNum: number;
	pageSize: number;
	status?: string;
	action?: string;
	templateId?: number;
	bindingId?: number;
	keyword?: string;
	startAt?: number;
	endAt?: number;
}

export interface ConfigDeployRollbackPayload {
	taskId: number;
	comment?: string;
}

export interface ConfigAnsiblePagePayload extends ConfigPagePayload {}

export interface ConfigAnsibleDetailPayload {
	id: number;
	versionId?: number;
}

export interface ConfigAnsibleAddPayload {
	name: string;
	description: string;
	enabled: string;
	content: string;
	defaultVars: string;
	remark: string;
}

export interface ConfigAnsibleEditPayload {
	id: number;
	name: string;
	description: string;
	enabled: string;
}

export interface ConfigAnsibleVersionSavePayload {
	playbookId: number;
	content: string;
	defaultVars: string;
	remark: string;
}

export interface ConfigAnsibleVersionDetailPayload {
	playbookId: number;
	versionId: number;
}

export interface ConfigAnsibleDiffPayload {
	playbookId: number;
	fromVersionId: number;
	toVersionId: number;
}

export interface ConfigAnsiblePublishPayload {
	playbookId: number;
	versionId: number;
	remark?: string;
}

export interface ConfigAnsibleExecutePayload {
	playbookId: number;
	versionId?: number;
	targetType: string;
	targetIds: number[];
	varSetId?: number;
	extraVars?: Record<string, any>;
	checkMode: string;
	timeout: number;
	ticketId?: number;
}

export interface ConfigAnsibleRunPagePayload {
	pageNum: number;
	pageSize: number;
	status?: string;
	playbookId?: number;
	checkMode?: string;
	keyword?: string;
	startAt?: number;
	endAt?: number;
}

const post = <T = any>(url: string, data: object = {}): Promise<ConfigApiResult<T>> => {
	return request({ url, method: 'post', data }) as unknown as Promise<ConfigApiResult<T>>;
};

/**
 * 配置管理模块 API（全部为静态 POST，前缀 /api/config）
 * 与设计文档第 11 节的 47 个接口一一对应。
 */
export function useConfigApi() {
	return {
		// 目标与环境（2）
		getTargetOptions: (data: ConfigTargetOptionsPayload = {}) => post<ConfigTargetOptionsType>('/api/config/target/options', data),
		getAnsibleStatus: (data: object = {}) => post<ConfigAnsibleStatusType>('/api/config/ansible/status', data),

		// 配置模板（12）
		getTemplatePage: (data: ConfigTemplatePagePayload) => post<RowConfigTemplateType[]>('/api/config/template/page', data),
		getTemplateDetail: (data: ConfigTemplateDetailPayload) => post<ConfigTemplateDetailType>('/api/config/template/detail', data),
		addTemplate: (data: ConfigTemplateAddPayload) => post<{ id: number; versionId: number; versionNo: number }>('/api/config/template/add', data),
		editTemplate: (data: ConfigTemplateEditPayload) => post<void>('/api/config/template/edit', data),
		deleteTemplate: (data: ConfigIdPayload) => post<void>('/api/config/template/delete', data),
		saveTemplateVersion: (data: ConfigTemplateVersionSavePayload) =>
			post<{ versionId: number; versionNo: number }>('/api/config/template/version/save', data),
		getTemplateVersionList: (data: ConfigTemplateVersionListPayload) =>
			post<ConfigVersionItemType[]>('/api/config/template/version/list', data),
		getTemplateVersionDetail: (data: ConfigTemplateVersionDetailPayload) =>
			post<ConfigTemplateVersionType>('/api/config/template/version/detail', data),
		getTemplateVersionDiff: (data: ConfigTemplateDiffPayload) => post<ConfigVersionDiffType>('/api/config/template/version/diff', data),
		publishTemplateVersion: (data: ConfigTemplatePublishPayload) =>
			post<{ action: string }>('/api/config/template/publish', data),
		previewTemplateRender: (data: ConfigTemplateRenderPreviewPayload) =>
			post<ConfigRenderPreviewType>('/api/config/template/render-preview', data),
		getTemplateOptions: (data: object = {}) =>
			post<
				{ id: number; name: string; publishedVersionId: number; publishedVersionNo: number; enabled: string }[]
			>('/api/config/template/options', data),

		// 变量集（7）
		getVarSetPage: (data: ConfigPagePayload) => post<RowConfigVarSetType[]>('/api/config/varset/page', data),
		getVarSetDetail: (data: ConfigIdPayload) => post<ConfigVarSetDetailType>('/api/config/varset/detail', data),
		addVarSet: (data: ConfigVarSetAddPayload) => post<{ id: number }>('/api/config/varset/add', data),
		editVarSet: (data: ConfigVarSetEditPayload) => post<void>('/api/config/varset/edit', data),
		deleteVarSet: (data: ConfigIdPayload) => post<void>('/api/config/varset/delete', data),
		toggleVarSet: (data: ConfigTogglePayload) => post<void>('/api/config/varset/toggle', data),
		getVarSetOptions: (data: object = {}) => post<ConfigVarSetOptionType[]>('/api/config/varset/options', data),

		// 配置项（6）
		getBindingPage: (data: ConfigBindingPagePayload) => post<RowConfigBindingType[]>('/api/config/binding/page', data),
		getBindingDetail: (data: ConfigIdPayload) => post<ConfigBindingDetailType>('/api/config/binding/detail', data),
		addBinding: (data: ConfigBindingAddPayload) => post<{ id: number }>('/api/config/binding/add', data),
		editBinding: (data: ConfigBindingEditPayload) => post<void>('/api/config/binding/edit', data),
		deleteBinding: (data: ConfigIdPayload) => post<void>('/api/config/binding/delete', data),
		toggleBinding: (data: ConfigTogglePayload) => post<void>('/api/config/binding/toggle', data),

		// 下发与回滚（5）
		previewDeploy: (data: ConfigDeployPreviewPayload) => post<ConfigDeployPreviewType>('/api/config/deploy/preview', data),
		confirmDeploy: (data: { taskId: number }) => post<void>('/api/config/deploy/confirm', data),
		getDeployPage: (data: ConfigDeployPagePayload) => post<RowConfigDeployTaskType[]>('/api/config/deploy/page', data),
		getDeployDetail: (data: ConfigIdPayload) => post<ConfigDeployDetailType>('/api/config/deploy/detail', data),
		rollbackDeploy: (data: ConfigDeployRollbackPayload) => post<{ rollbackTaskId: number }>('/api/config/deploy/rollback', data),

		// Ansible Playbook（15）
		getAnsiblePage: (data: ConfigAnsiblePagePayload) => post<RowAnsiblePlaybookType[]>('/api/config/ansible/page', data),
		getAnsibleDetail: (data: ConfigAnsibleDetailPayload) => post<AnsibleDetailType>('/api/config/ansible/detail', data),
		addAnsible: (data: ConfigAnsibleAddPayload) =>
			post<{ id: number; versionId: number; versionNo: number }>('/api/config/ansible/add', data),
		editAnsible: (data: ConfigAnsibleEditPayload) => post<void>('/api/config/ansible/edit', data),
		deleteAnsible: (data: ConfigIdPayload) => post<void>('/api/config/ansible/delete', data),
		saveAnsibleVersion: (data: ConfigAnsibleVersionSavePayload) =>
			post<{ versionId: number; versionNo: number }>('/api/config/ansible/version/save', data),
		getAnsibleVersionList: (data: { playbookId: number }) => post<ConfigVersionItemType[]>('/api/config/ansible/version/list', data),
		getAnsibleVersionDetail: (data: ConfigAnsibleVersionDetailPayload) =>
			post<AnsibleTemplateVersionType>('/api/config/ansible/version/detail', data),
		getAnsibleVersionDiff: (data: ConfigAnsibleDiffPayload) => post<ConfigVersionDiffType>('/api/config/ansible/version/diff', data),
		publishAnsibleVersion: (data: ConfigAnsiblePublishPayload) =>
			post<{ action: string }>('/api/config/ansible/publish', data),
		previewAnsibleExecute: (data: ConfigAnsibleExecutePayload) =>
			post<AnsibleExecutePreviewType>('/api/config/ansible/execute-preview', data),
		executeAnsible: (data: ConfigAnsibleExecutePayload) =>
			post<{ runId: number; runNo: string }>('/api/config/ansible/execute', data),
		getAnsibleRunPage: (data: ConfigAnsibleRunPagePayload) => post<RowAnsibleRunType[]>('/api/config/ansible/run/page', data),
		getAnsibleRunDetail: (data: ConfigIdPayload) => post<AnsibleRunDetailType>('/api/config/ansible/run/detail', data),
		cancelAnsibleRun: (data: ConfigIdPayload) => post<void>('/api/config/ansible/run/cancel', data),
	};
}
