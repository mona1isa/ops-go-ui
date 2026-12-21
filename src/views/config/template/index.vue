<template>
	<div class="layout-padding">
		<div class="layout-padding-view layout-padding-auto config-page">
			<el-card shadow="hover">
				<div class="app-search mb15">
					<el-input
						v-model="state.tableData.param.keyword"
						size="default"
						placeholder="名称 / 说明"
						style="max-width: 180px"
						clearable
						@keyup.enter="onSearch"
					/>
					<el-select v-model="state.tableData.param.category" size="default" placeholder="分类" style="max-width: 130px; margin-left: 10px" clearable filterable allow-create>
						<el-option v-for="item in CONFIG_TEMPLATE_CATEGORIES" :key="item" :label="item" :value="item" />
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
					<el-button size="default" plain type="success" class="ml10" v-auths="['config:template:add']" @click="onOpenCreate">
						<el-icon><ele-FolderAdd /></el-icon>
						新建模板
					</el-button>
				</div>

				<el-table :data="state.tableData.data" v-loading="state.tableData.loading" style="width: 100%">
					<template #empty>
						<el-empty :image-size="72" description="暂无配置模板">
							<div class="empty-desc">点击「新建模板」，保存并发布版本后即可在配置项中下发。</div>
							<el-button v-auths="['config:template:add']" type="primary" plain @click="onOpenCreate">新建模板</el-button>
						</el-empty>
					</template>
					<el-table-column prop="name" label="名称" min-width="150" show-overflow-tooltip />
					<el-table-column label="分类" width="100" show-overflow-tooltip>
						<template #default="scope">{{ scope.row.category || '—' }}</template>
					</el-table-column>
					<el-table-column label="当前发布版本" width="130">
						<template #default="scope">
							<el-tag v-if="scope.row.publishedVersionId" type="success" size="small" effect="plain">v{{ scope.row.publishedVersionNo }}</el-tag>
							<el-tooltip v-else content="尚未发布版本，发布后才能用于配置项下发" placement="top">
								<el-tag type="info" size="small">未发布</el-tag>
							</el-tooltip>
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
								v-auths="['config:template:edit']"
								@click="onToggle(scope.row)"
							/>
						</template>
					</el-table-column>
					<el-table-column label="最近发布" min-width="160">
						<template #default="scope">
							<span v-if="scope.row.publishedAt">{{ scope.row.publishedBy || '—' }} · {{ formatShortTime(scope.row.publishedAt) }}</span>
							<span v-else class="muted">—</span>
						</template>
					</el-table-column>
					<el-table-column label="更新时间" width="150">
						<template #default="scope">{{ formatShortTime(scope.row.updatedAt) }}</template>
					</el-table-column>
					<el-table-column label="操作" width="240" fixed="right">
						<template #default="scope">
							<el-button size="small" text type="primary" v-auths="['config:template:edit']" @click="onOpenEditMeta(scope.row)">编辑信息</el-button>
							<el-button size="small" text type="primary" v-auths="['config:template:detail']" @click="onOpenEditor(scope.row)">版本与编辑</el-button>
							<el-button size="small" text type="danger" v-auths="['config:template:delete']" @click="onRowDel(scope.row)">删除</el-button>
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

			<TemplateEditor ref="editorRef" @refresh="getTableData" />

			<el-dialog v-model="meta.visible" title="编辑模板信息" width="560px" :close-on-click-modal="false">
				<el-form :model="meta.form" label-width="80px">
					<el-form-item label="模板名称" required>
						<el-input v-model="meta.form.name" maxlength="64" placeholder="请输入模板名称" />
					</el-form-item>
					<el-form-item label="分类">
						<el-select v-model="meta.form.category" filterable allow-create class="w100" placeholder="分类">
							<el-option v-for="item in CONFIG_TEMPLATE_CATEGORIES" :key="item" :label="item" :value="item" />
						</el-select>
					</el-form-item>
					<el-form-item label="说明">
						<el-input v-model="meta.form.description" type="textarea" :rows="3" maxlength="500" placeholder="模板说明（可选）" />
					</el-form-item>
					<el-form-item label="启用状态">
						<el-switch v-model="meta.form.enabled" active-value="1" inactive-value="0" inline-prompt active-text="启" inactive-text="禁" />
					</el-form-item>
				</el-form>
				<template #footer>
					<el-button @click="meta.visible = false">取消</el-button>
					<el-button type="primary" :loading="meta.saving" @click="onSaveMeta">保存</el-button>
				</template>
			</el-dialog>
		</div>
	</div>
</template>

<script setup lang="ts" name="configTemplateIndex">
import { onMounted, reactive, ref } from 'vue';
import { ElMessage } from 'element-plus';
import { useConfigApi } from '/@/api/config';
import type { RowConfigTemplateType } from '/@/types/views';
import {
	CONFIG_TEMPLATE_CATEGORIES,
	confirmConfigAction,
	formatShortTime,
	getConfigErrorStatus,
	handleConfigActionError,
} from '/@/views/config/components/dict';
import TemplateEditor from '/@/views/config/template/components/TemplateEditor.vue';

const configApi = useConfigApi();
const editorRef = ref();

const state = reactive<ConfigTemplateTableType>({
	tableData: {
		data: [],
		total: 0,
		loading: false,
		param: {
			pageNum: 1,
			pageSize: 10,
			keyword: '',
			category: '',
			enabled: '',
		},
	},
});

const meta = reactive({
	visible: false,
	saving: false,
	form: { id: 0, name: '', category: '', description: '', enabled: '1' },
});

const buildQuery = () => {
	const p = state.tableData.param;
	const query: Record<string, any> = { pageNum: p.pageNum, pageSize: p.pageSize };
	if (p.keyword && String(p.keyword).trim()) query.keyword = String(p.keyword).trim();
	if (p.category) query.category = p.category;
	if (p.enabled) query.enabled = p.enabled;
	return query;
};

const getTableData = async () => {
	state.tableData.loading = true;
	try {
		const res = await configApi.getTemplatePage(buildQuery() as any);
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

const onSearch = () => {
	state.tableData.param.pageNum = 1;
	getTableData();
};

const onReset = () => {
	state.tableData.param.keyword = '';
	state.tableData.param.category = '';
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

const onOpenCreate = () => {
	editorRef.value?.open(null);
};

const onOpenEditor = (row: RowConfigTemplateType) => {
	editorRef.value?.open(row);
};

const onOpenEditMeta = (row: RowConfigTemplateType) => {
	meta.form = {
		id: row.id,
		name: row.name,
		category: row.category || '',
		description: row.description || '',
		enabled: row.enabled === '0' ? '0' : '1',
	};
	meta.visible = true;
};

const onSaveMeta = async () => {
	if (meta.saving) return;
	if (!meta.form.name.trim()) {
		ElMessage.warning('请输入模板名称');
		return;
	}
	meta.saving = true;
	try {
		const res = await configApi.editTemplate({
			id: meta.form.id,
			name: meta.form.name.trim(),
			category: meta.form.category,
			description: meta.form.description,
			enabled: meta.form.enabled,
		});
		if (res && res.code === 200) {
			ElMessage.success('保存成功');
			meta.visible = false;
			getTableData();
		} else if (res && res.msg) {
			ElMessage.error(res.msg);
		}
	} catch (error) {
		handleConfigActionError(error, getTableData);
	} finally {
		meta.saving = false;
	}
};

const onToggle = async (row: RowConfigTemplateType) => {
	try {
		const res = await configApi.editTemplate({
			id: row.id,
			name: row.name,
			category: row.category || '',
			description: row.description || '',
			enabled: row.enabled,
		});
		if (res && res.code === 200) {
			ElMessage.success('修改成功');
			getTableData();
		}
	} catch (error) {
		handleConfigActionError(error, getTableData);
		getTableData();
	}
};

const onRowDel = (row: RowConfigTemplateType) => {
	confirmConfigAction(`此操作将删除配置模板「${row.name}」，是否继续？被配置项引用时无法删除。`, '删除配置模板').then(async (ok) => {
		if (!ok) return;
		try {
			const res = await configApi.deleteTemplate({ id: row.id });
			if (res && res.code === 200) {
				ElMessage.success('删除成功');
				getTableData();
			}
		} catch (error) {
			handleConfigActionError(error, getTableData);
		}
	});
};

onMounted(() => {
	getTableData();
});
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
