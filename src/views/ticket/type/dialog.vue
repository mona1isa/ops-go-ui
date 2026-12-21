<template>
	<div class="ticket-type-dialog">
		<el-dialog :title="state.dialog.title" v-model="state.dialog.visible" width="720px" :close-on-click-modal="false">
			<el-form ref="formRef" :rules="rules" :model="state.form" label-width="110px">
				<el-row :gutter="20">
					<el-col :span="12" class="mb20">
						<el-form-item label="类型编码" prop="code">
							<el-input
								v-model="state.form.code"
								:disabled="state.dialog.type === 'edit'"
								placeholder="如 permission"
								maxlength="32"
								class="w100"
							/>
							<div class="form-tip">小写字母开头，仅含小写字母、数字、下划线，长度 2~32；类型创建后编码不可修改</div>
						</el-form-item>
					</el-col>
					<el-col :span="12" class="mb20">
						<el-form-item label="类型名称" prop="name">
							<el-input v-model="state.form.name" placeholder="请输入类型名称" maxlength="64" class="w100" />
						</el-form-item>
					</el-col>
					<el-col :span="24" class="mb20">
						<el-form-item label="类型说明" prop="description">
							<el-input v-model="state.form.description" type="textarea" :rows="2" maxlength="500" placeholder="用途说明（可选）" />
						</el-form-item>
					</el-col>
					<el-col :span="12" class="mb20">
						<el-form-item label="图标" prop="icon">
							<el-input v-model="state.form.icon" placeholder="Element Plus 图标名（可选）" maxlength="64" class="w100" />
						</el-form-item>
					</el-col>
					<el-col :span="12" class="mb20">
						<el-form-item label="审批流程" prop="flowId">
							<el-select v-model="state.form.flowId" placeholder="请选择审批流程" class="w100" filterable>
								<el-option v-for="item in flowOptions" :key="item.id" :label="item.name" :value="item.id" />
							</el-select>
							<div v-if="flowOptions.length === 0" class="form-tip">暂无启用的审批流程，请先在「审批流程」页面新增并启用</div>
						</el-form-item>
					</el-col>
					<el-col :span="12" class="mb20">
						<el-form-item label="是否需要执行" prop="needExecute">
							<el-radio-group v-model="state.form.needExecute">
								<el-radio label="1">是</el-radio>
								<el-radio label="0">否</el-radio>
							</el-radio-group>
							<div class="form-tip">选「是」时审批通过后需「开始执行 → 完成」；选「否」时审批通过后可直接完成</div>
						</el-form-item>
					</el-col>
					<el-col :span="12" class="mb20">
						<el-form-item label="允许申请人自审" prop="allowSelfApprove">
							<el-radio-group v-model="state.form.allowSelfApprove">
								<el-radio label="1">允许</el-radio>
								<el-radio label="0">禁止</el-radio>
							</el-radio-group>
							<div class="form-tip">禁止时申请人不能审批自己的工单；工单管理员与超管不受此限制</div>
						</el-form-item>
					</el-col>
					<el-col :span="8" class="mb20">
						<el-form-item label="SLA 小时" prop="slaHours">
							<el-input-number v-model="state.form.slaHours" :min="0" :max="8760" controls-position="right" class="w100" />
							<div class="form-tip">0 表示不限制</div>
						</el-form-item>
					</el-col>
					<el-col :span="8" class="mb20">
						<el-form-item label="排序" prop="sort">
							<el-input-number v-model="state.form.sort" :min="0" :max="9999" controls-position="right" class="w100" />
						</el-form-item>
					</el-col>
					<el-col :span="8" class="mb20">
						<el-form-item label="启用状态" prop="enabled">
							<el-switch v-model="state.form.enabled" active-value="1" inactive-value="0" inline-prompt active-text="启" inactive-text="禁" />
						</el-form-item>
					</el-col>
					<el-col :span="12" class="mb20">
						<el-form-item label="执行器" prop="executor">
							<el-select v-model="state.form.executor" class="w100">
								<el-option v-for="item in TICKET_EXECUTOR_OPTIONS" :key="item.value" :label="item.label" :value="item.value" />
							</el-select>
						</el-form-item>
					</el-col>
					<el-col :span="24" class="mb20" v-if="state.form.executor !== 'none'">
						<el-form-item label="执行器参数" prop="execConfig">
							<el-input
								v-model="state.form.execConfig"
								type="textarea"
								:rows="4"
								placeholder='JSON 对象，如 {"instanceIds":[1,2]}'
								class="json-input"
							/>
							<div class="form-tip">本期仅保存配置，不会自动执行；参数需为 JSON 对象，勿填写密码、密钥等敏感内容</div>
						</el-form-item>
					</el-col>
					<el-col :span="24" class="mb20">
						<el-form-item label="备注" prop="remark">
							<el-input v-model="state.form.remark" type="textarea" :rows="2" maxlength="500" placeholder="内部备注（可选）" />
						</el-form-item>
					</el-col>
				</el-row>
			</el-form>
			<template #footer>
				<el-button @click="state.dialog.visible = false">取消</el-button>
				<el-button
					type="primary"
					:loading="state.saving"
					:disabled="state.saving"
					v-auths="[state.dialog.type === 'edit' ? 'ticket:type:edit' : 'ticket:type:add']"
					@click="onSubmit"
				>
					保存
				</el-button>
			</template>
		</el-dialog>
	</div>
</template>

<script setup lang="ts" name="ticketTypeDialog">
import { reactive, ref } from 'vue';
import { ElMessage } from 'element-plus';
import { useTicketApi } from '/@/api/ticket';
import type { RowTicketTypeItem, TicketFlowOptionType } from '/@/types/views';
import { isJsonObjectText, TICKET_EXECUTOR_OPTIONS } from '/@/views/ticket/components/dict';
import { getErrorStatus, handleTicketActionError } from '/@/views/ticket/components/ticketActions';

const emit = defineEmits(['refresh']);
const ticketApi = useTicketApi();
const formRef = ref();
const flowOptions = ref<TicketFlowOptionType[]>([]);

const createForm = () => ({
	id: 0,
	code: '',
	name: '',
	description: '',
	icon: '',
	needExecute: '1',
	allowSelfApprove: '0',
	executor: 'none',
	execConfig: '',
	slaHours: 0,
	flowId: undefined as number | undefined,
	sort: 1,
	enabled: '1',
	remark: '',
});

const state = reactive({
	form: createForm(),
	dialog: { visible: false, title: '', type: 'add' as 'add' | 'edit' },
	saving: false,
});

const rules = reactive({
	code: [
		{
			validator: (_rule: any, value: string, callback: (error?: Error) => void) => {
				if (state.dialog.type === 'edit') {
					callback();
					return;
				}
				if (!value || !/^[a-z][a-z0-9_]{1,31}$/.test(value)) {
					callback(new Error('编码需小写字母开头，仅含小写字母、数字、下划线，长度 2~32'));
					return;
				}
				callback();
			},
			trigger: 'blur',
		},
	],
	name: [{ required: true, message: '请输入类型名称', trigger: 'blur' }],
	flowId: [{ required: true, message: '请选择审批流程', trigger: 'change' }],
});

const loadFlowOptions = async (current?: { flowId?: number; flowName?: string }) => {
	try {
		const res = await ticketApi.getFlowOptions();
		if (res && res.code === 200) {
			const list = [...(res.data || [])];
			if (current?.flowId && !list.some((item) => item.id === current.flowId)) {
				list.push({ id: current.flowId, name: `${current.flowName || '#' + current.flowId}（停用）` });
			}
			flowOptions.value = list;
		}
	} catch (error) {
		// 拦截器已提示错误
	}
};

const openDialog = async (type: 'add' | 'edit', row?: RowTicketTypeItem) => {
	state.dialog.type = type;
	state.dialog.title = type === 'edit' ? '编辑工单类型' : '新增工单类型';
	state.form = createForm();
	flowOptions.value = [];
	if (type === 'edit' && row) {
		state.form = {
			id: row.id,
			code: row.code,
			name: row.name,
			description: row.description || '',
			icon: row.icon || '',
			needExecute: row.needExecute === '0' ? '0' : '1',
			allowSelfApprove: row.allowSelfApprove === '1' ? '1' : '0',
			executor: row.executor || 'none',
			execConfig: row.execConfig || '',
			slaHours: row.slaHours || 0,
			flowId: row.flowId,
			sort: row.sort,
			enabled: row.enabled === '0' ? '0' : '1',
			remark: row.remark || '',
		};
		state.dialog.visible = true;
		await loadFlowOptions({ flowId: row.flowId, flowName: row.flowName });
		return;
	}
	state.dialog.visible = true;
	await loadFlowOptions();
};

const validateForm = async (): Promise<boolean> => {
	if (!formRef.value) return false;
	try {
		await formRef.value.validate();
	} catch (error) {
		return false;
	}
	if (!isJsonObjectText(state.form.execConfig)) {
		ElMessage.warning('执行器参数必须是合法的 JSON 对象');
		return false;
	}
	return true;
};

const onSubmit = async () => {
	if (state.saving) return;
	if (!(await validateForm())) return;
	state.saving = true;
	try {
		const payload = {
			code: state.form.code.trim(),
			name: state.form.name.trim(),
			description: state.form.description,
			icon: state.form.icon.trim(),
			needExecute: state.form.needExecute,
			allowSelfApprove: state.form.allowSelfApprove,
			executor: state.form.executor,
			execConfig: state.form.execConfig.trim(),
			slaHours: Number(state.form.slaHours) || 0,
			flowId: Number(state.form.flowId) || 0,
			sort: Number(state.form.sort) || 0,
			enabled: state.form.enabled,
			remark: state.form.remark.trim(),
		};
		const res =
			state.dialog.type === 'edit'
				? await ticketApi.editType({ id: state.form.id, ...payload })
				: await ticketApi.addType(payload);
		if (res && res.code === 200) {
			ElMessage.success(state.dialog.type === 'edit' ? '保存成功' : '新增成功');
			state.dialog.visible = false;
			emit('refresh');
		} else if (res && res.msg) {
			ElMessage.error(res.msg);
		}
	} catch (error) {
		const status = getErrorStatus(error);
		if (status === 403 || status === 409) {
			state.dialog.visible = false;
			emit('refresh');
		}
		handleTicketActionError(error, () => emit('refresh'));
	} finally {
		state.saving = false;
	}
};

defineExpose({ openDialog });
</script>

<style scoped lang="scss">
.form-tip {
	font-size: 12px;
	line-height: 1.6;
	color: var(--el-text-color-secondary);
}

.json-input :deep(textarea) {
	font-family: var(--og-font-mono, Consolas, monospace);
	font-size: 12px;
}
</style>
