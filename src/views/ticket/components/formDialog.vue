<template>
	<div class="ticket-form-dialog">
		<el-dialog :title="state.dialog.title" v-model="state.dialog.visible" width="760px" :close-on-click-modal="false">
			<el-form ref="formRef" :rules="rules" :model="state.form" label-width="100px" class="ticket-form">
				<el-row :gutter="20">
					<el-col :span="12" class="mb20">
						<el-form-item label="工单类型" prop="typeId">
							<el-select v-model="state.form.typeId" placeholder="请选择工单类型" class="w100" filterable>
								<el-option v-for="item in typeOptions" :key="item.id" :label="item.name" :value="item.id" />
							</el-select>
							<div v-if="typeOptions.length === 0" class="form-tip">暂无启用的工单类型，请先在「工单类型」页面新增或启用</div>
						</el-form-item>
					</el-col>
					<el-col :span="12" class="mb20">
						<el-form-item label="优先级" prop="priority">
							<el-select v-model="state.form.priority" placeholder="请选择优先级" class="w100">
								<el-option v-for="item in TICKET_PRIORITY_OPTIONS" :key="item.value" :label="item.label" :value="item.value" />
							</el-select>
						</el-form-item>
					</el-col>
					<el-col :span="24" v-if="typeHint" class="mb10">
						<div class="type-hint">{{ typeHint }}</div>
					</el-col>
					<el-col :span="24" class="mb20">
						<el-form-item label="标题" prop="title">
							<el-input v-model="state.form.title" placeholder="请简要描述申请事项" maxlength="128" show-word-limit class="w100" />
						</el-form-item>
					</el-col>
					<el-col :span="24" class="mb20">
						<el-form-item label="正文" prop="content">
							<el-input
								v-model="state.form.content"
								type="textarea"
								:rows="8"
								maxlength="20000"
								show-word-limit
								placeholder="请填写申请说明、背景或处理目标"
							/>
						</el-form-item>
					</el-col>
					<el-col :span="24" class="mb20">
						<el-collapse v-model="extraOpen">
							<el-collapse-item title="扩展信息（JSON，可选）" name="extra">
								<el-input
									v-model="state.form.extra"
									type="textarea"
									:rows="5"
									:placeholder="extraPlaceholder"
									class="json-input"
								/>
								<div class="extra-bar">
									<span class="form-tip">扩展信息需为 JSON 对象，请勿填写密码、密钥等敏感内容</span>
									<el-button size="small" text type="primary" @click="onFillTemplate">填入示例</el-button>
								</div>
							</el-collapse-item>
						</el-collapse>
					</el-col>
					<el-col :span="24" class="mb20" v-if="state.dialog.type === 'add'">
						<el-form-item label="备注" prop="remark">
							<el-input v-model="state.form.remark" type="textarea" :rows="2" maxlength="500" placeholder="内部备注（可选）" />
						</el-form-item>
					</el-col>
				</el-row>
			</el-form>
			<template #footer>
				<el-button @click="state.dialog.visible = false">取消</el-button>
				<el-button :loading="state.saving" :disabled="state.saving || state.submitting" @click="onSaveDraft">保存草稿</el-button>
				<el-button
					type="primary"
					:loading="state.submitting"
					:disabled="state.saving || state.submitting"
					v-auths="['ticket:submit']"
					@click="onSaveAndSubmit"
				>
					保存并提交
				</el-button>
			</template>
		</el-dialog>
	</div>
</template>

<script setup lang="ts" name="ticketFormDialog">
import { computed, reactive, ref } from 'vue';
import { ElMessage } from 'element-plus';
import { useTicketApi } from '/@/api/ticket';
import { isJsonObjectText, extraTemplate, TICKET_PRIORITY_OPTIONS } from '/@/views/ticket/components/dict';
import { getErrorStatus, handleTicketActionError } from '/@/views/ticket/components/ticketActions';

const emit = defineEmits(['refresh']);
const ticketApi = useTicketApi();

const formRef = ref();
const typeOptions = ref<any[]>([]);
const extraOpen = ref<string[]>([]);

const createForm = () => ({
	id: 0,
	typeId: undefined as number | undefined,
	title: '',
	content: '',
	priority: 'normal',
	extra: '',
	remark: '',
});

const rules = reactive({
	typeId: [{ required: true, message: '请选择工单类型', trigger: 'change' }],
	title: [
		{ required: true, message: '请输入标题', trigger: 'blur' },
		{ max: 128, message: '标题不能超过 128 个字符', trigger: 'blur' },
	],
});

const state = reactive({
	form: createForm(),
	dialog: { visible: false, title: '', type: 'add' as 'add' | 'edit' },
	saving: false,
	submitting: false,
});

const selectedType = computed(() => typeOptions.value.find((item) => item.id === state.form.typeId));

const typeHint = computed(() => {
	const t = selectedType.value;
	if (!t) return '';
	const execute = t.needExecute === '1' ? '需执行' : '无需执行';
	const self = t.allowSelfApprove === '1' ? '允许自审' : '禁止自审';
	const sla = t.slaHours > 0 ? `${t.slaHours} 小时` : '不限';
	return `审批通过后${execute} · ${self} · 审批流程：${t.flowName || '未绑定'} · SLA：${sla}`;
});

const extraPlaceholder = computed(() => extraTemplate(selectedType.value?.code));

const loadTypeOptions = async (current?: { typeId?: number; typeName?: string }) => {
	try {
		const res = await ticketApi.getTypeOptions();
		if (res && res.code === 200) {
			const list = [...(res.data || [])];
			if (current?.typeId && !list.some((item) => item.id === current.typeId)) {
				list.push({
					id: current.typeId,
					code: '',
					name: `${current.typeName || '#' + current.typeId}（停用）`,
					needExecute: '',
					allowSelfApprove: '',
					slaHours: 0,
					flowId: 0,
					flowName: '',
				});
			}
			typeOptions.value = list;
		}
	} catch (error) {
		// 拦截器已提示错误
	}
};

const openDialog = async (type: 'add' | 'edit', row?: any, preset?: { typeId?: number }) => {
	state.dialog.type = type;
	state.dialog.title = type === 'edit' ? '编辑工单' : '新建工单';
	state.form = createForm();
	typeOptions.value = [];
	if (type === 'edit' && row) {
		state.form = {
			id: row.id,
			typeId: row.typeId,
			title: row.title || '',
			content: row.content || '',
			priority: row.priority || 'normal',
			extra: row.extra || '',
			remark: row.remark || '',
		};
		state.dialog.visible = true;
		extraOpen.value = state.form.extra ? ['extra'] : [];
		await loadTypeOptions({ typeId: row.typeId, typeName: row.typeName });
		return;
	}
	if (preset?.typeId) state.form.typeId = preset.typeId;
	state.dialog.visible = true;
	extraOpen.value = [];
	await loadTypeOptions();
};

const onFillTemplate = () => {
	state.form.extra = extraPlaceholder.value;
	extraOpen.value = ['extra'];
};

const validateForm = async (): Promise<boolean> => {
	if (!formRef.value) return false;
	try {
		await formRef.value.validate();
	} catch (error) {
		return false;
	}
	if (!isJsonObjectText(state.form.extra)) {
		ElMessage.warning('扩展信息必须是合法的 JSON 对象');
		extraOpen.value = ['extra'];
		return false;
	}
	return true;
};

const buildPayload = () => ({
	typeId: Number(state.form.typeId),
	title: state.form.title.trim(),
	content: state.form.content,
	priority: state.form.priority,
	extra: state.form.extra.trim(),
});

/** 保存草稿，返回工单 ID；失败返回 null */
const saveDraft = async (): Promise<number | null> => {
	if (state.dialog.type === 'edit') {
		const res = await ticketApi.editTicket({ id: state.form.id, ...buildPayload() });
		if (res && res.code === 200) return state.form.id;
		if (res && res.msg) ElMessage.error(res.msg);
		return null;
	}
	const res = await ticketApi.addTicket({ ...buildPayload(), remark: state.form.remark.trim() });
	if (res && res.code === 200 && res.data?.id) return res.data.id;
	if (res && res.msg) ElMessage.error(res.msg);
	return null;
};

const onSaveDraft = async () => {
	if (state.saving || state.submitting) return;
	if (!(await validateForm())) return;
	state.saving = true;
	try {
		const id = await saveDraft();
		if (id) {
			ElMessage.success(state.dialog.type === 'edit' ? '已保存修改' : '已保存草稿');
			state.dialog.visible = false;
			emit('refresh');
		}
	} catch (error) {
		handleTicketActionError(error, () => {
			state.dialog.visible = false;
			emit('refresh');
		});
	} finally {
		state.saving = false;
	}
};

const onSaveAndSubmit = async () => {
	if (state.saving || state.submitting) return;
	if (!(await validateForm())) return;
	state.submitting = true;
	let savedId: number | null = null;
	try {
		savedId = await saveDraft();
		if (!savedId) return;
		await ticketApi.submitTicket({ id: savedId });
		ElMessage.success('已提交审批');
		state.dialog.visible = false;
		emit('refresh');
	} catch (error) {
		if (savedId) {
			// 草稿已保存，提交失败：保留草稿，关闭弹框并刷新列表
			state.dialog.visible = false;
			emit('refresh');
			handleTicketActionError(error, () => emit('refresh'));
		} else {
			const status = getErrorStatus(error);
			if (status === 403 || status === 409) {
				state.dialog.visible = false;
				emit('refresh');
			}
			handleTicketActionError(error, () => emit('refresh'));
		}
	} finally {
		state.submitting = false;
	}
};

defineExpose({ openDialog });
</script>

<style scoped lang="scss">
.type-hint {
	font-size: 12px;
	line-height: 1.6;
	color: var(--el-text-color-secondary);
	background: var(--el-fill-color-light);
	border-radius: 6px;
	padding: 8px 12px;
}

.form-tip {
	font-size: 12px;
	line-height: 1.6;
	color: var(--el-text-color-secondary);
}

.extra-bar {
	display: flex;
	align-items: center;
	justify-content: space-between;
	gap: 12px;
	margin-top: 8px;
}

.json-input :deep(textarea) {
	font-family: var(--og-font-mono, Consolas, monospace);
	font-size: 12px;
}
</style>
