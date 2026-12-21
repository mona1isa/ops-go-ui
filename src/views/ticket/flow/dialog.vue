<template>
	<div class="ticket-flow-dialog">
		<el-dialog :title="state.dialog.title" v-model="state.dialog.visible" width="820px" :close-on-click-modal="false">
			<el-form ref="formRef" :rules="rules" :model="state.form" label-width="90px">
				<el-row :gutter="20">
					<el-col :span="12" class="mb20">
						<el-form-item label="流程名称" prop="name">
							<el-input v-model="state.form.name" placeholder="请输入流程名称" maxlength="64" class="w100" />
						</el-form-item>
					</el-col>
					<el-col :span="12" class="mb20">
						<el-form-item label="启用状态" prop="enabled">
							<el-switch v-model="state.form.enabled" active-value="1" inactive-value="0" inline-prompt active-text="启" inactive-text="禁" />
						</el-form-item>
					</el-col>
					<el-col :span="24" class="mb20">
						<el-form-item label="流程说明" prop="description">
							<el-input v-model="state.form.description" type="textarea" :rows="2" maxlength="500" placeholder="用途说明（可选）" />
						</el-form-item>
					</el-col>
				</el-row>
			</el-form>

			<div class="nodes-head">
				<div class="section-title">审批节点（串行，顺序即审批顺序）</div>
				<el-button size="small" type="primary" plain @click="onAddNode">添加节点</el-button>
			</div>
			<div v-if="state.nodes.length === 0" class="muted">请至少添加一个审批节点</div>
			<div v-for="(node, idx) in state.nodes" :key="node.key" class="node-card">
				<div class="node-card-head">
					<span class="node-index">节点 {{ idx + 1 }}</span>
					<div class="node-ops">
						<el-button size="small" text type="primary" :disabled="idx === 0" @click="onMoveNode(idx, -1)">上移</el-button>
						<el-button size="small" text type="primary" :disabled="idx === state.nodes.length - 1" @click="onMoveNode(idx, 1)">下移</el-button>
						<el-button size="small" text type="danger" :disabled="state.nodes.length <= 1" @click="onRemoveNode(idx)">删除</el-button>
					</div>
				</div>
				<el-row :gutter="16">
					<el-col :span="12" class="mb16">
						<div class="field-label">节点名称</div>
						<el-input v-model="node.name" placeholder="如：直属主管审批" maxlength="64" />
					</el-col>
					<el-col :span="12" class="mb16">
						<div class="field-label">审批人类型</div>
						<el-radio-group v-model="node.approverType" @change="onApproverTypeChange(node)">
							<el-radio v-for="item in TICKET_APPROVER_TYPES" :key="item.value" :label="item.value">{{ item.label }}</el-radio>
						</el-radio-group>
					</el-col>
					<el-col :span="24" class="mb16">
						<div class="field-label">审批人（多选，节点内或签）</div>
						<el-select
							v-if="node.approverType === 'user'"
							v-model="node.approverIds"
							multiple
							filterable
							remote
							:remote-method="searchUsers"
							:loading="userLoading"
							placeholder="搜索并选择用户"
							class="w100"
						>
							<el-option v-for="u in userOptions" :key="u.id" :label="u.label" :value="u.id" />
						</el-select>
						<el-select v-else v-model="node.approverIds" multiple filterable placeholder="请选择角色" class="w100">
							<el-option v-for="r in roleOptions" :key="r.id" :label="r.name" :value="r.id" />
						</el-select>
					</el-col>
					<el-col :span="24">
						<div class="field-label">审批模式</div>
						<el-radio-group v-model="node.approveMode">
							<el-radio label="any">或签（任一审批人同意即通过）</el-radio>
							<el-radio label="all" disabled>会签（后续支持）</el-radio>
						</el-radio-group>
					</el-col>
				</el-row>
			</div>

			<div class="role-tip">
				<p>节点审批人配置为某个角色时，请到『角色管理』把『待我审批』页面及『同意/驳回』按钮授权给该角色，否则该角色用户看不到待办且接口会被拒绝。</p>
				<p>配置审批人需要相应的查询权限：选择「指定用户」时需具备用户查询权限（/api/user/page），选择「指定角色」时需具备角色查询权限（/api/role/list）；否则下拉列表无法加载。</p>
			</div>

			<template #footer>
				<el-button @click="state.dialog.visible = false">取消</el-button>
				<el-button
					type="primary"
					:loading="state.saving"
					:disabled="state.saving"
					v-auths="[state.dialog.type === 'edit' ? 'ticket:flow:edit' : 'ticket:flow:add']"
					@click="onSubmit"
				>
					保存
				</el-button>
			</template>
		</el-dialog>
	</div>
</template>

<script setup lang="ts" name="ticketFlowDialog">
import { reactive, ref } from 'vue';
import { ElMessage } from 'element-plus';
import { useTicketApi } from '/@/api/ticket';
import { useUserInfoApi } from '/@/api/user';
import { useRoleApi } from '/@/api/role';
import type { RowTicketFlowType } from '/@/types/views';
import { TICKET_APPROVER_TYPES } from '/@/views/ticket/components/dict';
import { getErrorStatus, handleTicketActionError } from '/@/views/ticket/components/ticketActions';

interface FlowNodeForm {
	key: number;
	name: string;
	approverType: string;
	approverIds: number[];
	approveMode: string;
}

const emit = defineEmits(['refresh']);
const ticketApi = useTicketApi();
const userApi = useUserInfoApi();
const roleApi = useRoleApi();
const formRef = ref();

let nodeKey = 0;
const createNode = (): FlowNodeForm => ({
	key: ++nodeKey,
	name: '',
	approverType: 'role',
	approverIds: [],
	approveMode: 'any',
});

const state = reactive({
	form: { id: 0, name: '', description: '', enabled: '1' },
	nodes: [] as FlowNodeForm[],
	dialog: { visible: false, title: '', type: 'add' as 'add' | 'edit' },
	saving: false,
});

const userOptions = ref<{ id: number; label: string }[]>([]);
const roleOptions = ref<{ id: number; name: string }[]>([]);
const userLoading = ref(false);

const rules = reactive({
	name: [
		{ required: true, message: '请输入流程名称', trigger: 'blur' },
		{ max: 64, message: '流程名称不能超过 64 个字符', trigger: 'blur' },
	],
});

const mergeUserOptions = (list: { id: number; label: string }[]) => {
	const map = new Map(userOptions.value.map((item) => [item.id, item] as const));
	list.forEach((item) => map.set(item.id, item));
	userOptions.value = Array.from(map.values());
};

const loadUsers = async (keyword = '') => {
	userLoading.value = true;
	try {
		const res = await userApi.getUserPage({ pageNum: 1, pageSize: 50, userName: keyword.trim() });
		const rows = res?.data?.data || [];
		mergeUserOptions(
			rows.map((u: any) => ({
				id: u.id,
				label: `${u.userName}${u.nickname ? `（${u.nickname}）` : ''}`,
			}))
		);
	} catch (error) {
		// 拦截器已提示错误
	} finally {
		userLoading.value = false;
	}
};

const searchUsers = (keyword: string) => {
	loadUsers(keyword || '');
};

const loadRoles = async () => {
	try {
		const res = await roleApi.getRoleList({});
		if (res && res.code === 200) {
			roleOptions.value = (res.data || []).map((r: any) => ({ id: r.id, name: r.name }));
		}
	} catch (error) {
		// 拦截器已提示错误
	}
};

const loadBaseOptions = async () => {
	await Promise.all([loadRoles(), loadUsers()]);
};

const openDialog = async (type: 'add' | 'edit', row?: RowTicketFlowType) => {
	state.dialog.type = type;
	state.dialog.title = type === 'edit' ? '编辑审批流程' : '新增审批流程';
	state.form = { id: 0, name: '', description: '', enabled: '1' };
	state.nodes = [];
	userOptions.value = [];
	roleOptions.value = [];
	if (type === 'edit' && row) {
		state.form = {
			id: row.id,
			name: row.name,
			description: row.description || '',
			enabled: row.enabled === '0' ? '0' : '1',
		};
		state.nodes = [...(row.nodes || [])]
			.sort((a, b) => a.seq - b.seq)
			.map((n) => ({
				key: ++nodeKey,
				name: n.name,
				approverType: n.approverType || 'role',
				approverIds: [...(n.approverIds || [])],
				approveMode: 'any',
			}));
		state.dialog.visible = true;
		await loadBaseOptions();
		// 回填已选审批人的展示名（兼容已停用/已删除的用户或角色）
		const fallbackUsers: { id: number; label: string }[] = [];
		const fallbackRoles: { id: number; name: string }[] = [];
		(row.nodes || []).forEach((n) => {
			(n.approverIds || []).forEach((id, index) => {
				const name = n.approverNames?.[index] || `#${id}`;
				if (n.approverType === 'user') {
					if (!userOptions.value.some((u) => u.id === id)) fallbackUsers.push({ id, label: name });
				} else if (!roleOptions.value.some((r) => r.id === id)) {
					fallbackRoles.push({ id, name });
				}
			});
		});
		if (fallbackUsers.length > 0) mergeUserOptions(fallbackUsers);
		if (fallbackRoles.length > 0) {
			const map = new Map(roleOptions.value.map((r) => [r.id, r] as const));
			fallbackRoles.forEach((r) => map.set(r.id, r));
			roleOptions.value = Array.from(map.values());
		}
		return;
	}
	state.nodes = [createNode()];
	state.dialog.visible = true;
	await loadBaseOptions();
};

const onAddNode = () => {
	state.nodes.push(createNode());
};

const onRemoveNode = (index: number) => {
	if (state.nodes.length <= 1) return;
	state.nodes.splice(index, 1);
};

const onMoveNode = (index: number, offset: number) => {
	const target = index + offset;
	if (target < 0 || target >= state.nodes.length) return;
	const list = [...state.nodes];
	const [item] = list.splice(index, 1);
	list.splice(target, 0, item);
	state.nodes = list;
};

const onApproverTypeChange = (node: FlowNodeForm) => {
	node.approverIds = [];
};

const validateForm = async (): Promise<boolean> => {
	if (!formRef.value) return false;
	try {
		await formRef.value.validate();
	} catch (error) {
		return false;
	}
	if (state.nodes.length === 0) {
		ElMessage.warning('请至少添加一个审批节点');
		return false;
	}
	for (let i = 0; i < state.nodes.length; i++) {
		const node = state.nodes[i];
		if (!node.name.trim()) {
			ElMessage.warning(`请填写节点 ${i + 1} 的名称`);
			return false;
		}
		if (!node.approverIds || node.approverIds.length === 0) {
			ElMessage.warning(`请为节点 ${i + 1} 选择审批人`);
			return false;
		}
	}
	return true;
};

const onSubmit = async () => {
	if (state.saving) return;
	if (!(await validateForm())) return;
	state.saving = true;
	try {
		const payload = {
			name: state.form.name.trim(),
			description: state.form.description,
			enabled: state.form.enabled,
			nodes: state.nodes.map((node) => ({
				name: node.name.trim(),
				approverType: node.approverType,
				approverIds: Array.from(new Set(node.approverIds)),
				approveMode: 'any',
			})),
		};
		const res =
			state.dialog.type === 'edit'
				? await ticketApi.editFlow({ id: state.form.id, ...payload })
				: await ticketApi.addFlow(payload);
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
.nodes-head {
	display: flex;
	align-items: center;
	justify-content: space-between;
	margin: 4px 0 12px;
}

.section-title {
	font-size: 13px;
	font-weight: 600;
	color: var(--el-text-color-primary);
}

.node-card {
	border: 1px solid var(--og-hairline, var(--el-border-color-lighter));
	border-radius: 8px;
	padding: 12px 14px;
	margin-bottom: 12px;
	background: var(--el-fill-color-blank);
}

.node-card-head {
	display: flex;
	align-items: center;
	justify-content: space-between;
	margin-bottom: 10px;
}

.node-index {
	font-size: 13px;
	font-weight: 600;
	color: var(--el-text-color-primary);
}

.node-ops {
	display: flex;
	align-items: center;
	gap: 2px;
}

.field-label {
	font-size: 12px;
	color: var(--el-text-color-secondary);
	margin-bottom: 6px;
}

.muted {
	font-size: 12px;
	color: var(--el-text-color-secondary);
	padding: 8px 0;
}

.role-tip {
	margin-top: 8px;
	padding: 10px 12px;
	font-size: 12px;
	line-height: 1.7;
	color: var(--el-text-color-regular);
	background: var(--el-fill-color-light);
	border-left: 3px solid var(--el-color-warning);
	border-radius: 4px;

	p {
		margin: 0;
	}

	p + p {
		margin-top: 6px;
	}
}
</style>
