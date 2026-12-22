<template>
	<div class="layout-padding">
		<div class="layout-padding-view layout-padding-auto config-page">
			<el-card shadow="hover">
				<div class="app-search mb15">
					<el-input v-model="state.tableData.param.keyword" size="default" placeholder="配置项名称" style="max-width: 180px" clearable @keyup.enter="onSearch" />
					<el-select
						v-if="canUseTemplateOptions"
						v-model="state.tableData.param.templateId"
						size="default"
						placeholder="模板"
						style="max-width: 170px; margin-left: 10px"
						clearable
						filterable
					>
						<el-option v-for="item in templateOptions" :key="item.id" :label="item.name" :value="item.id" />
					</el-select>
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
					<el-button size="default" plain type="success" class="ml10" v-auths="['config:binding:add']" @click="onOpenAdd">
						<el-icon><ele-FolderAdd /></el-icon>
						新增配置项
					</el-button>
				</div>

				<el-table :data="state.tableData.data" v-loading="state.tableData.loading" style="width: 100%">
					<template #empty>
						<el-empty :image-size="72" description="暂无配置项">
							<div class="empty-desc">配置项绑定模板、变量集与目标主机，预览后确认即可下发配置文件。</div>
							<el-button v-auths="['config:binding:add']" type="primary" plain @click="onOpenAdd">新增配置项</el-button>
						</el-empty>
					</template>
					<el-table-column prop="name" label="名称" min-width="140" show-overflow-tooltip />
					<el-table-column label="模板" min-width="170">
						<template #default="scope">
							<div>{{ scope.row.templateName || '—' }}</div>
							<div v-if="templateVersionOf(scope.row)" class="cell-sub">
								<el-tag v-if="templateVersionOf(scope.row)!.publishedVersionId" :type="templateVersionOf(scope.row)!.enabled === '0' ? 'info' : 'success'" size="small" effect="plain">
									v{{ templateVersionOf(scope.row)!.publishedVersionNo }}
								</el-tag>
								<el-tag v-if="templateVersionOf(scope.row)!.publishedVersionId && templateVersionOf(scope.row)!.enabled === '0'" type="danger" size="small" effect="plain" class="ml5">已停用</el-tag>
								<el-tag v-else-if="!templateVersionOf(scope.row)!.publishedVersionId" type="warning" size="small" effect="plain">未发布版本</el-tag>
							</div>
						</template>
					</el-table-column>
					<el-table-column label="变量集" width="120" show-overflow-tooltip>
						<template #default="scope">{{ scope.row.varSetName || '—' }}</template>
					</el-table-column>
					<el-table-column label="目标" width="130">
						<template #default="scope">
							<el-tooltip :content="`${targetTypeLabel(scope.row.targetType)}目标，展开后共 ${scope.row.targetCount || 0} 台主机`" placement="top">
								<span>{{ targetTypeLabel(scope.row.targetType) }} · {{ scope.row.targetCount || 0 }} 台主机</span>
							</el-tooltip>
						</template>
					</el-table-column>
					<el-table-column label="远端路径" min-width="180" show-overflow-tooltip>
						<template #default="scope"><span class="mono-text">{{ scope.row.remotePath || '—' }}</span></template>
					</el-table-column>
					<el-table-column label="校验 / 重载命令" min-width="170">
						<template #default="scope">
							<el-tooltip :content="scope.row.validateCmd || '未配置校验命令'" placement="top">
								<div class="cmd-line"><span class="cmd-label">校验</span><span class="cmd-ellipsis mono-text">{{ scope.row.validateCmd || '—' }}</span></div>
							</el-tooltip>
							<el-tooltip :content="scope.row.reloadCmd || '未配置重载命令'" placement="top">
								<div class="cmd-line"><span class="cmd-label">重载</span><span class="cmd-ellipsis mono-text">{{ scope.row.reloadCmd || '—' }}</span></div>
							</el-tooltip>
						</template>
					</el-table-column>
					<el-table-column label="sudo" width="70">
						<template #default="scope">
							<el-tag v-if="scope.row.useSudo === '1'" type="warning" size="small" effect="plain">sudo</el-tag>
							<span v-else class="muted">否</span>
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
								v-auths="['config:binding:toggle']"
								@click="onToggle(scope.row)"
							/>
						</template>
					</el-table-column>
					<el-table-column label="操作" width="200" fixed="right">
						<template #default="scope">
							<el-tooltip :disabled="scope.row.enabled === '1'" content="配置项已停用，启用后才能预览下发" placement="top">
								<span>
									<el-button
										size="small"
										text
										type="success"
										v-auths="['config:deploy:preview']"
										:disabled="scope.row.enabled !== '1'"
										@click="onOpenDeploy(scope.row)"
									>
										下发
									</el-button>
								</span>
							</el-tooltip>
							<el-button size="small" text type="primary" v-auths="['config:binding:edit']" @click="onOpenEdit(scope.row)">修改</el-button>
							<el-button size="small" text type="danger" v-auths="['config:binding:delete']" @click="onRowDel(scope.row)">删除</el-button>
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

			<!-- 新增/修改配置项 -->
			<el-dialog v-model="form.visible" :title="form.title" width="860px" :close-on-click-modal="false">
				<el-form :model="form.data" label-width="100px">
					<el-row :gutter="16">
						<el-col :span="12" class="mb16">
							<el-form-item label="名称" required>
								<el-input v-model="form.data.name" maxlength="64" placeholder="请输入配置项名称" />
							</el-form-item>
						</el-col>
						<el-col :span="12" class="mb16">
							<el-form-item label="启用">
								<el-switch v-model="form.data.enabled" active-value="1" inactive-value="0" inline-prompt active-text="启" inactive-text="禁" />
							</el-form-item>
						</el-col>
						<el-col :span="12" class="mb16">
							<el-form-item label="配置模板" required>
								<el-select v-model="form.data.templateId" placeholder="请选择配置模板" class="w100" filterable>
									<el-option
										v-for="item in formTemplateOptions"
										:key="item.id"
										:label="`${item.name}${item.publishedVersionId ? '（v' + item.publishedVersionNo + '）' : '（未发布）'}`"
										:value="item.id"
										:disabled="!item.publishedVersionId && item.disabled !== false"
									/>
								</el-select>
								<div v-if="!canUseTemplateOptions" class="form-tip">当前账号缺少配置模板下拉权限（config:template:options），无法选择模板</div>
								<div v-else-if="selectedTemplate && !selectedTemplate.publishedVersionId" class="form-tip warn-tip">
									该模板尚未发布版本，请先在配置模板页面发布后再下发
								</div>
							</el-form-item>
						</el-col>
						<el-col :span="12" class="mb16">
							<el-form-item label="变量集">
								<el-select v-model="form.data.varSetId" placeholder="不使用变量集" class="w100" clearable filterable>
									<el-option v-for="item in formVarSetOptions" :key="item.id" :label="item.name" :value="item.id" />
								</el-select>
								<div v-if="!canUseVarSetOptions" class="form-tip">当前账号缺少变量集下拉权限（config:var:options），无法选择变量集</div>
							</el-form-item>
						</el-col>
						<el-col :span="24" class="mb16">
							<el-form-item label="目标类型">
								<el-radio-group v-model="form.data.targetType" @change="onTargetTypeChange">
									<el-radio v-for="item in CONFIG_TARGET_TYPE_OPTIONS" :key="item.value" :label="item.value">{{ item.label }}</el-radio>
								</el-radio-group>
							</el-form-item>
						</el-col>
						<el-col :span="24" class="mb16">
							<el-form-item label="目标" required>
								<TargetSelector ref="targetSelectorRef" v-model="form.data.targetIds" :target-type="form.data.targetType" />
							</el-form-item>
						</el-col>
						<el-col :span="12" class="mb16">
							<el-form-item label="远端路径" required>
								<el-input v-model="form.data.remotePath" placeholder="/etc/nginx/conf.d/app.conf" class="mono-input" />
								<div class="form-tip">绝对路径，不允许 .. 段，禁止 /etc/shadow、/etc/sudoers、/root/.ssh/、/proc/、/sys/、/dev/ 等前缀</div>
							</el-form-item>
						</el-col>
						<el-col :span="12" class="mb16">
							<el-form-item label="文件权限">
								<el-select v-model="form.data.fileMode" class="w100" filterable allow-create default-first-option>
									<el-option v-for="mode in CONFIG_FILE_MODE_OPTIONS" :key="mode" :label="mode" :value="mode" />
								</el-select>
								<div class="form-tip">八进制权限，格式 0xxx，如 0644</div>
							</el-form-item>
						</el-col>
						<el-col :span="8" class="mb16">
							<el-form-item label="属主">
								<el-input v-model="form.data.fileOwner" placeholder="留空表示不改" maxlength="32" />
							</el-form-item>
						</el-col>
						<el-col :span="8" class="mb16">
							<el-form-item label="属组">
								<el-input v-model="form.data.fileGroup" placeholder="留空表示不改" maxlength="32" />
							</el-form-item>
						</el-col>
						<el-col :span="8" class="mb16">
							<el-form-item label="单主机超时">
								<el-input-number v-model="form.data.timeout" :min="5" :max="3600" controls-position="right" class="w100" />
								<div class="form-tip">秒，范围 5–3600</div>
							</el-form-item>
						</el-col>
						<el-col :span="12" class="mb16">
							<el-form-item label="使用 sudo">
								<el-switch v-model="form.data.useSudo" active-value="1" inactive-value="0" inline-prompt active-text="是" inactive-text="否" />
								<div class="form-tip">开启后命令以 sudo -n 执行，目标机需为登录用户配置免密 sudo，不会提示输入密码</div>
							</el-form-item>
						</el-col>
						<el-col :span="12" class="mb16">
							<el-form-item label="替换前备份">
								<el-switch v-model="form.data.backupEnabled" active-value="1" inactive-value="0" inline-prompt active-text="是" inactive-text="否" />
								<el-input-number
									v-model="form.data.backupKeep"
									:min="1"
									:max="20"
									controls-position="right"
									style="width: 100px; margin-left: 10px"
									:disabled="form.data.backupEnabled !== '1'"
								/>
								<span class="form-tip ml5">保留份数</span>
								<div class="form-tip">关闭备份时校验或重载失败将无法自动恢复原文件，强烈建议开启</div>
							</el-form-item>
						</el-col>
						<el-col :span="24" class="mb16">
							<el-form-item label="校验命令">
								<el-select v-model="form.data.validateCmd" class="w100" filterable allow-create clearable placeholder="不校验（可留空），或选择/输入白名单命令">
									<el-option v-for="cmd in CONFIG_VALIDATE_CMD_PRESETS" :key="cmd" :label="cmd" :value="cmd" />
								</el-select>
								<div class="form-tip">需符合服务端命令白名单（如 nginx -t、httpd -t、bash -n /path、true），不允许自带 sudo</div>
							</el-form-item>
						</el-col>
						<el-col :span="24" class="mb16">
							<el-form-item label="重载命令">
								<el-select v-model="form.data.reloadCmd" class="w100" filterable allow-create clearable placeholder="不重载（可留空），或选择/输入白名单命令">
									<el-option v-for="cmd in CONFIG_RELOAD_CMD_PRESETS" :key="cmd" :label="cmd" :value="cmd" />
								</el-select>
								<div class="form-tip">需符合服务端命令白名单（如 nginx -s reload、systemctl reload nginx、supervisorctl update、true），不允许自带 sudo</div>
							</el-form-item>
						</el-col>
						<el-col :span="24" class="mb16">
							<el-form-item label="说明">
								<el-input v-model="form.data.description" type="textarea" :rows="2" maxlength="500" placeholder="配置项用途说明（可选）" />
							</el-form-item>
						</el-col>
					</el-row>
				</el-form>
				<template #footer>
					<el-button @click="form.visible = false">取消</el-button>
					<el-button type="primary" :loading="form.saving" :disabled="form.saving" @click="onSave">保存</el-button>
				</template>
			</el-dialog>

			<DeployPreviewDialog ref="deployDialogRef" @refresh="getTableData" />
		</div>
	</div>
</template>

<script setup lang="ts" name="configBindingIndex">
import { computed, onMounted, reactive, ref } from 'vue';
import { ElMessage } from 'element-plus';
import { useConfigApi } from '/@/api/config';
import type { ConfigVarSetOptionType, RowConfigBindingType } from '/@/types/views';
import {
	CONFIG_FILE_MODE_OPTIONS,
	CONFIG_RELOAD_CMD_PRESETS,
	CONFIG_TARGET_TYPE_OPTIONS,
	CONFIG_VALIDATE_CMD_PRESETS,
	confirmConfigAction,
	getConfigErrorStatus,
	handleConfigActionError,
	hasConfigPerm,
	targetTypeLabel,
} from '/@/views/config/components/dict';
import TargetSelector from '/@/views/config/components/TargetSelector.vue';
import DeployPreviewDialog from '/@/views/config/binding/components/DeployPreviewDialog.vue';

const configApi = useConfigApi();
const deployDialogRef = ref();
const targetSelectorRef = ref();

const createForm = () => ({
	id: 0,
	name: '',
	templateId: undefined as number | undefined,
	varSetId: undefined as number | undefined,
	targetType: 'host',
	targetIds: [] as number[],
	remotePath: '',
	fileMode: '0644',
	fileOwner: '',
	fileGroup: '',
	useSudo: '0',
	backupEnabled: '1',
	backupKeep: 5,
	validateCmd: '',
	reloadCmd: '',
	timeout: 120,
	description: '',
	enabled: '1',
});

const state = reactive<ConfigBindingTableType>({
	tableData: {
		data: [],
		total: 0,
		loading: false,
		param: {
			pageNum: 1,
			pageSize: 10,
			keyword: '',
			templateId: undefined as number | undefined,
			enabled: '',
		},
	},
});

const form = reactive({
	visible: false,
	saving: false,
	title: '新增配置项',
	data: createForm(),
});

const templateOptions = ref<any[]>([]);
const varSetOptions = ref<ConfigVarSetOptionType[]>([]);
const formTemplateOptions = ref<any[]>([]);
const formVarSetOptions = ref<ConfigVarSetOptionType[]>([]);

const canUseTemplateOptions = computed(() => hasConfigPerm('config:template:options'));
const canUseVarSetOptions = computed(() => hasConfigPerm('config:var:options'));

const selectedTemplate = computed(() => formTemplateOptions.value.find((item) => item.id === form.data.templateId));

const templateVersionOf = (row: RowConfigBindingType) => {
	if (row.templateVersionNo !== undefined) {
		return {
			publishedVersionId: row.templateVersionNo || 0,
			publishedVersionNo: row.templateVersionNo || 0,
			enabled: row.templateEnabled ?? '1',
		};
	}
	const option = templateOptions.value.find((item) => item.id === row.templateId);
	return option
		? {
				publishedVersionId: option.publishedVersionId || 0,
				publishedVersionNo: option.publishedVersionNo || 0,
				enabled: option.enabled ?? '1',
			}
		: null;
};

const buildQuery = () => {
	const p = state.tableData.param;
	const query: Record<string, any> = { pageNum: p.pageNum, pageSize: p.pageSize };
	if (p.keyword && String(p.keyword).trim()) query.keyword = String(p.keyword).trim();
	if (p.templateId) query.templateId = p.templateId;
	if (p.enabled) query.enabled = p.enabled;
	return query;
};

const getTableData = async () => {
	state.tableData.loading = true;
	try {
		const res = await configApi.getBindingPage(buildQuery() as any);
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

const loadTemplateOptions = async () => {
	if (!canUseTemplateOptions.value) return;
	try {
		const res = await configApi.getTemplateOptions({});
		if (res && res.code === 200) templateOptions.value = res.data || [];
	} catch (error) {
		// 降级为不展示模板版本
	}
};

const loadVarSetOptions = async () => {
	if (!canUseVarSetOptions.value) return;
	try {
		const res = await configApi.getVarSetOptions({});
		if (res && res.code === 200) varSetOptions.value = res.data || [];
	} catch (error) {
		// 降级为空
	}
};

onMounted(async () => {
	await Promise.all([loadTemplateOptions(), loadVarSetOptions()]);
	getTableData();
});

const onSearch = () => {
	state.tableData.param.pageNum = 1;
	getTableData();
};

const onReset = () => {
	state.tableData.param.keyword = '';
	state.tableData.param.templateId = undefined;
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

const onTargetTypeChange = () => {
	form.data.targetIds = [];
};

const onOpenAdd = () => {
	form.title = '新增配置项';
	form.data = createForm();
	formTemplateOptions.value = [...templateOptions.value];
	formVarSetOptions.value = [...varSetOptions.value];
	form.visible = true;
};

const onOpenEdit = async (row: RowConfigBindingType) => {
	form.title = '修改配置项';
	formTemplateOptions.value = [...templateOptions.value];
	formVarSetOptions.value = [...varSetOptions.value];
	form.visible = true;
	try {
		const res = await configApi.getBindingDetail({ id: row.id });
		if (res && res.code === 200 && res.data) {
			const d = res.data;
			const targetIds = (d.targets || [])
				.filter((item) => item.type === (d.targetType || 'host'))
				.map((item) => item.id);
			form.data = {
				id: d.id,
				name: d.name || '',
				templateId: d.templateId,
				varSetId: d.varSetId || undefined,
				targetType: d.targetType || 'host',
				targetIds,
				remotePath: d.remotePath || '',
				fileMode: d.fileMode || '0644',
				fileOwner: d.fileOwner || '',
				fileGroup: d.fileGroup || '',
				useSudo: d.useSudo === '1' ? '1' : '0',
				backupEnabled: d.backupEnabled === '0' ? '0' : '1',
				backupKeep: d.backupKeep || 5,
				validateCmd: d.validateCmd || '',
				reloadCmd: d.reloadCmd || '',
				timeout: d.timeout || 120,
				description: d.description || '',
				enabled: d.enabled === '0' ? '0' : '1',
			};
			if (d.templateId && !formTemplateOptions.value.some((item) => item.id === d.templateId)) {
				const tplInfo = templateVersionOf(row);
				formTemplateOptions.value.push({
					id: d.templateId,
					name: d.templateName || `#${d.templateId}`,
					publishedVersionId: tplInfo?.publishedVersionId || 0,
					publishedVersionNo: tplInfo?.publishedVersionNo || 0,
					enabled: tplInfo?.enabled || '1',
					disabled: tplInfo?.enabled === '0',
				});
			}
			if (d.varSetId && !formVarSetOptions.value.some((item) => item.id === d.varSetId)) {
				formVarSetOptions.value.push({ id: d.varSetId, name: d.varSetName || `#${d.varSetId}`, varNames: [] });
			}
		}
	} catch (error) {
		form.visible = false;
		handleConfigActionError(error, getTableData);
	}
};

const validateForm = (): boolean => {
	if (!form.data.name.trim()) {
		ElMessage.warning('请输入配置项名称');
		return false;
	}
	if (!form.data.templateId) {
		ElMessage.warning('请选择配置模板');
		return false;
	}
	if (!form.data.targetIds || form.data.targetIds.length === 0) {
		ElMessage.warning('请选择目标主机或分组');
		return false;
	}
	const path = String(form.data.remotePath || '').trim();
	if (!path.startsWith('/') || path === '/' || path.includes('..')) {
		ElMessage.warning('远端路径需为绝对路径，不能为 /，且不能包含 .. 路径段');
		return false;
	}
	if (!/^0[0-7]{3}$/.test(String(form.data.fileMode || '').trim())) {
		ElMessage.warning('文件权限需为八进制格式 0xxx，如 0644');
		return false;
	}
	return true;
};

const onSave = async () => {
	if (form.saving) return;
	if (!validateForm()) return;
	form.saving = true;
	try {
		const payload = {
			name: form.data.name.trim(),
			templateId: Number(form.data.templateId),
			varSetId: Number(form.data.varSetId) || 0,
			targetType: form.data.targetType,
			targetIds: form.data.targetIds,
			remotePath: String(form.data.remotePath || '').trim(),
			fileMode: String(form.data.fileMode || '').trim(),
			fileOwner: form.data.fileOwner.trim(),
			fileGroup: form.data.fileGroup.trim(),
			useSudo: form.data.useSudo,
			backupEnabled: form.data.backupEnabled,
			backupKeep: Number(form.data.backupKeep) || 5,
			validateCmd: String(form.data.validateCmd || '').trim(),
			reloadCmd: String(form.data.reloadCmd || '').trim(),
			timeout: Number(form.data.timeout) || 120,
			description: form.data.description,
			enabled: form.data.enabled,
		};
		const res =
			form.data.id > 0
				? await configApi.editBinding({ id: form.data.id, ...payload })
				: await configApi.addBinding(payload);
		if (res && res.code === 200) {
			ElMessage.success(form.data.id > 0 ? '保存成功' : '新增成功');
			form.visible = false;
			getTableData();
		} else if (res && res.msg) {
			ElMessage.error(res.msg);
		}
	} catch (error) {
		form.visible = false;
		handleConfigActionError(error, getTableData);
	} finally {
		form.saving = false;
	}
};

const onOpenDeploy = (row: RowConfigBindingType) => {
	deployDialogRef.value?.open(row);
};

const onToggle = async (row: RowConfigBindingType) => {
	try {
		const res = await configApi.toggleBinding({ id: row.id, enabled: row.enabled });
		if (res && res.code === 200) {
			ElMessage.success('修改成功');
			getTableData();
		}
	} catch (error) {
		handleConfigActionError(error, getTableData);
		getTableData();
	}
};

const onRowDel = (row: RowConfigBindingType) => {
	confirmConfigAction(`此操作将删除配置项「${row.name}」，是否继续？不影响历史下发任务。`, '删除配置项').then(async (ok) => {
		if (!ok) return;
		try {
			const res = await configApi.deleteBinding({ id: row.id });
			if (res && res.code === 200) {
				ElMessage.success('删除成功');
				getTableData();
			}
		} catch (error) {
			handleConfigActionError(error, getTableData);
		}
	});
};
</script>

<style scoped lang="scss">
.layout-padding-view {
	overflow-y: auto;
}

.config-page {
	> * {
		flex-shrink: 0;
		min-height: max-content;
	}
}

.cell-sub {
	margin-top: 4px;
}

.cmd-line {
	display: flex;
	align-items: center;
	gap: 6px;
	line-height: 1.7;
}

.cmd-label {
	flex: none;
	font-size: 12px;
	color: var(--el-text-color-secondary);
}

.cmd-ellipsis {
	display: inline-block;
	max-width: 190px;
	overflow: hidden;
	text-overflow: ellipsis;
	white-space: nowrap;
}

.mono-text {
	font-family: var(--og-font-mono, Consolas, monospace);
	font-size: 12px;
}

.form-tip {
	font-size: 12px;
	line-height: 1.6;
	color: var(--el-text-color-secondary);
}

.warn-tip {
	color: var(--og-warning, var(--el-color-warning));
}

.muted {
	font-size: 12px;
	color: var(--el-text-color-secondary);
}

.empty-desc {
	max-width: 420px;
	margin: 0 auto 12px;
	font-size: 12px;
	line-height: 1.7;
	color: var(--el-text-color-secondary);
	text-align: center;
}
</style>
