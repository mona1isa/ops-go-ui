<template>
	<div class="layout-padding">
		<div class="layout-padding-view layout-padding-auto config-page">
			<el-card shadow="hover">
				<div class="app-search mb15">
					<el-input v-model="state.tableData.param.keyword" size="default" placeholder="名称 / 说明" style="max-width: 180px" clearable @keyup.enter="onSearch" />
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
					<el-button size="default" plain type="success" class="ml10" v-auths="['config:var:add']" @click="onOpenAdd">
						<el-icon><ele-FolderAdd /></el-icon>
						新增变量集
					</el-button>
				</div>

				<el-table :data="state.tableData.data" v-loading="state.tableData.loading" style="width: 100%">
					<template #empty>
						<el-empty :image-size="72" description="暂无变量集">
							<div class="empty-desc">变量集用于保存多套环境的具体变量值；敏感值保存后仅显示掩码。</div>
							<el-button v-auths="['config:var:add']" type="primary" plain @click="onOpenAdd">新增变量集</el-button>
						</el-empty>
					</template>
					<el-table-column prop="name" label="名称" min-width="150" show-overflow-tooltip />
					<el-table-column label="说明" min-width="180" show-overflow-tooltip>
						<template #default="scope">{{ scope.row.description || '—' }}</template>
					</el-table-column>
					<el-table-column prop="varCount" label="变量数" width="90" />
					<el-table-column label="敏感变量数" width="105">
						<template #default="scope">
							<el-tag v-if="scope.row.sensitiveCount > 0" type="warning" size="small" effect="plain">{{ scope.row.sensitiveCount }}</el-tag>
							<span v-else>0</span>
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
								v-auths="['config:var:toggle']"
								@click="onToggle(scope.row)"
							/>
						</template>
					</el-table-column>
					<el-table-column label="更新时间" width="150">
						<template #default="scope">{{ formatShortTime(scope.row.updatedAt) }}</template>
					</el-table-column>
					<el-table-column label="操作" width="190" fixed="right">
						<template #default="scope">
							<el-button size="small" text type="primary" v-auths="['config:var:detail']" @click="onViewDetail(scope.row)">查看</el-button>
							<el-button size="small" text type="primary" v-auths="['config:var:edit']" @click="onOpenEdit(scope.row)">修改</el-button>
							<el-button size="small" text type="danger" v-auths="['config:var:delete']" @click="onRowDel(scope.row)">删除</el-button>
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

			<!-- 新增/修改变量集 -->
			<el-dialog v-model="form.visible" :title="form.title" width="820px" :close-on-click-modal="false">
				<el-form :model="form.data" label-width="80px">
					<el-row :gutter="16">
						<el-col :span="10">
							<el-form-item label="名称" required>
								<el-input v-model="form.data.name" maxlength="64" placeholder="如：生产环境" />
							</el-form-item>
						</el-col>
						<el-col :span="10">
							<el-form-item label="说明">
								<el-input v-model="form.data.description" maxlength="500" placeholder="用途说明（可选）" />
							</el-form-item>
						</el-col>
						<el-col :span="4">
							<el-form-item label="启用">
								<el-switch v-model="form.data.enabled" active-value="1" inactive-value="0" inline-prompt active-text="启" inactive-text="禁" />
							</el-form-item>
						</el-col>
					</el-row>
				</el-form>
				<el-alert
					type="warning"
					:closable="false"
					show-icon
					class="mb10"
					title="敏感值仅通过此表单保存，保存后不再回显；接口、日志与前端均只保留掩码，后端加密存储。修改变量时留空表示清空该值，敏感变量回传 ****** 表示保持原值。"
				/>
				<div class="vars-head">
					<div class="section-title">变量列表</div>
					<el-button size="small" plain type="primary" @click="onAddVar">添加变量</el-button>
				</div>
				<div class="vars-table-wrap">
					<el-table :data="form.data.vars" size="small" border style="width: 100%">
						<template #empty><div class="muted">暂无变量，点击「添加变量」新增</div></template>
						<el-table-column label="变量名" min-width="150">
							<template #default="scope">
								<el-input v-model="scope.row.name" size="small" placeholder="如：listen_port" />
							</template>
						</el-table-column>
						<el-table-column label="值" min-width="190">
							<template #default="scope">
								<el-input
									v-model="scope.row.value"
									size="small"
									:type="scope.row.sensitive ? 'password' : 'text'"
									:placeholder="scope.row.sensitive ? (scope.row.hasValue ? '已设置，留空不修改' : '请输入敏感值') : '请输入值'"
									autocomplete="off"
								/>
							</template>
						</el-table-column>
						<el-table-column label="敏感" width="72">
							<template #default="scope">
								<el-switch v-model="scope.row.sensitive" size="small" @change="onVarSensitiveChange(scope.row)" />
							</template>
						</el-table-column>
						<el-table-column label="" width="64">
							<template #default="scope">
								<el-button size="small" text type="danger" @click="form.data.vars.splice(scope.$index, 1)">删除</el-button>
							</template>
						</el-table-column>
					</el-table>
				</div>
				<div class="muted mt8">变量名需以字母或下划线开头，仅含字母、数字、下划线，长度不超过 64；不可重名。敏感变量值不会写入浏览器本地存储。</div>
				<template #footer>
					<el-button @click="form.visible = false">取消</el-button>
					<el-button type="primary" :loading="form.saving" :disabled="form.saving" @click="onSave">保存</el-button>
				</template>
			</el-dialog>

			<!-- 查看变量集 -->
			<el-dialog v-model="detail.visible" :title="`变量集详情：${detail.data?.name || ''}`" width="720px">
				<div v-loading="detail.loading">
					<el-descriptions :column="2" border size="small" class="mb15">
						<el-descriptions-item label="名称">{{ detail.data?.name || '—' }}</el-descriptions-item>
						<el-descriptions-item label="状态">
							<el-tag :type="detail.data?.enabled === '0' ? 'info' : 'success'" size="small">{{ detail.data?.enabled === '0' ? '停用' : '启用' }}</el-tag>
						</el-descriptions-item>
						<el-descriptions-item label="说明" :span="2">{{ detail.data?.description || '—' }}</el-descriptions-item>
					</el-descriptions>
					<el-table :data="detail.data?.vars || []" size="small" border style="width: 100%">
						<template #empty><div class="muted">暂无变量</div></template>
						<el-table-column prop="name" label="变量名" min-width="150" show-overflow-tooltip />
						<el-table-column label="值（掩码）" min-width="160">
							<template #default="scope">
								<span class="mono-text">{{ scope.row.sensitive ? (scope.row.hasValue === false ? '—' : '******') : scope.row.value || '—' }}</span>
							</template>
						</el-table-column>
						<el-table-column label="敏感" width="80">
							<template #default="scope">
								<el-tag :type="scope.row.sensitive ? 'warning' : 'info'" size="small" effect="plain">{{ scope.row.sensitive ? '敏感' : '普通' }}</el-tag>
							</template>
						</el-table-column>
						<el-table-column label="是否已设置" width="100">
							<template #default="scope">
								<el-tag :type="scope.row.hasValue === false ? 'info' : 'success'" size="small" effect="plain">{{ scope.row.hasValue === false ? '未设置' : '已设置' }}</el-tag>
							</template>
						</el-table-column>
					</el-table>
				</div>
				<template #footer>
					<el-button @click="detail.visible = false">关闭</el-button>
				</template>
			</el-dialog>
		</div>
	</div>
</template>

<script setup lang="ts" name="configVariableIndex">
import { onMounted, reactive, ref } from 'vue';
import { ElMessage } from 'element-plus';
import { useConfigApi } from '/@/api/config';
import type { ConfigVarSetDetailType, ConfigVarSetVarType, RowConfigVarSetType } from '/@/types/views';
import {
	confirmConfigAction,
	formatShortTime,
	handleConfigActionError,
} from '/@/views/config/components/dict';

interface VarFormRow {
	name: string;
	value: string;
	sensitive: boolean;
	hasValue?: boolean;
}

const configApi = useConfigApi();

const state = reactive<ConfigVarSetTableType>({
	tableData: {
		data: [],
		total: 0,
		loading: false,
		param: {
			pageNum: 1,
			pageSize: 10,
			keyword: '',
			enabled: '',
		},
	},
});

const createFormRow = (sensitive = false): VarFormRow => ({ name: '', value: '', sensitive, hasValue: false });

const form = reactive({
	visible: false,
	saving: false,
	title: '新增变量集',
	mode: 'add' as 'add' | 'edit',
	data: { id: 0, name: '', description: '', enabled: '1', vars: [] as VarFormRow[] },
});

const detail = reactive({
	visible: false,
	loading: false,
	data: null as ConfigVarSetDetailType | null,
});

const buildQuery = () => {
	const p = state.tableData.param;
	const query: Record<string, any> = { pageNum: p.pageNum, pageSize: p.pageSize };
	if (p.keyword && String(p.keyword).trim()) query.keyword = String(p.keyword).trim();
	if (p.enabled) query.enabled = p.enabled;
	return query;
};

const getTableData = async () => {
	state.tableData.loading = true;
	try {
		const res = await configApi.getVarSetPage(buildQuery() as any);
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

onMounted(() => {
	getTableData();
});

const onSearch = () => {
	state.tableData.param.pageNum = 1;
	getTableData();
};

const onReset = () => {
	state.tableData.param.keyword = '';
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

const onOpenAdd = () => {
	form.mode = 'add';
	form.title = '新增变量集';
	form.data = { id: 0, name: '', description: '', enabled: '1', vars: [createFormRow()] };
	form.visible = true;
};

const onOpenEdit = async (row: RowConfigVarSetType) => {
	form.mode = 'edit';
	form.title = '修改变量集';
	form.visible = true;
	try {
		const res = await configApi.getVarSetDetail({ id: row.id });
		if (res && res.code === 200 && res.data) {
			const d = res.data;
			form.data = {
				id: d.id,
				name: d.name || '',
				description: d.description || '',
				enabled: d.enabled === '0' ? '0' : '1',
				vars: (d.vars || []).map((item: ConfigVarSetVarType) => ({
					name: item.name || '',
					value: item.sensitive ? (item.hasValue === false ? '' : item.value || '******') : item.value || '',
					sensitive: !!item.sensitive,
					hasValue: item.hasValue !== false,
				})),
			};
		}
	} catch (error) {
		handleConfigActionError(error, () => {
			form.visible = false;
			getTableData();
		});
	}
};

const onViewDetail = async (row: RowConfigVarSetType) => {
	detail.visible = true;
	detail.data = null;
	detail.loading = true;
	try {
		const res = await configApi.getVarSetDetail({ id: row.id });
		if (res && res.code === 200) detail.data = res.data || null;
	} catch (error) {
		handleConfigActionError(error, () => detail.visible = false);
	} finally {
		detail.loading = false;
	}
};

const onAddVar = () => {
	form.data.vars.push(createFormRow());
};

const onVarSensitiveChange = (row: VarFormRow) => {
	// 敏感开关变化后必须重新输入新值，避免把非敏感明文带入敏感项或把密文当作新值。
	// 两个方向都要重置 hasValue：非敏感→敏感时若沿用原 hasValue=true，占位会提示
	// 「已设置，留空不修改」，但留空保存实际会清空值，语义不一致。
	row.value = '';
	row.hasValue = false;
};

const validateForm = (): boolean => {
	if (!form.data.name.trim()) {
		ElMessage.warning('请输入变量集名称');
		return false;
	}
	const names = new Set<string>();
	for (let i = 0; i < form.data.vars.length; i++) {
		const row = form.data.vars[i];
		const name = String(row.name || '').trim();
		if (!/^[A-Za-z_][A-Za-z0-9_]{0,63}$/.test(name)) {
			ElMessage.warning(`第 ${i + 1} 个变量名不合法：需以字母或下划线开头，仅含字母、数字、下划线，长度不超过 64`);
			return false;
		}
		if (names.has(name)) {
			ElMessage.warning(`变量名重复：${name}`);
			return false;
		}
		names.add(name);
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
			description: form.data.description,
			enabled: form.data.enabled,
			vars: form.data.vars.map((row) => ({
				name: String(row.name || '').trim(),
				value: row.value,
				sensitive: !!row.sensitive,
			})),
		};
		const res =
			form.mode === 'edit'
				? await configApi.editVarSet({ id: form.data.id, ...payload })
				: await configApi.addVarSet(payload);
		if (res && res.code === 200) {
			ElMessage.success(form.mode === 'edit' ? '保存成功' : '新增成功');
			form.visible = false;
			getTableData();
		} else if (res && res.msg) {
			ElMessage.error(res.msg);
		}
	} catch (error) {
		handleConfigActionError(error, getTableData);
	} finally {
		form.saving = false;
	}
};

const onToggle = async (row: RowConfigVarSetType) => {
	try {
		const res = await configApi.toggleVarSet({ id: row.id, enabled: row.enabled });
		if (res && res.code === 200) {
			ElMessage.success('修改成功');
			getTableData();
		}
	} catch (error) {
		handleConfigActionError(error, getTableData);
		getTableData();
	}
};

const onRowDel = (row: RowConfigVarSetType) => {
	confirmConfigAction(`此操作将删除变量集「${row.name}」，是否继续？被配置项引用时无法删除。`, '删除变量集').then(async (ok) => {
		if (!ok) return;
		try {
			const res = await configApi.deleteVarSet({ id: row.id });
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

.vars-head {
	display: flex;
	align-items: center;
	justify-content: space-between;
	margin-bottom: 8px;
}

.section-title {
	font-size: 13px;
	font-weight: 600;
	color: var(--el-text-color-primary);
}

.vars-table-wrap {
	max-height: 360px;
	overflow-y: auto;
}

.muted {
	font-size: 12px;
	line-height: 1.6;
	color: var(--el-text-color-secondary);
}

.mt8 {
	margin-top: 8px;
}

.mono-text {
	font-family: var(--og-font-mono, Consolas, monospace);
	font-size: 12px;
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
