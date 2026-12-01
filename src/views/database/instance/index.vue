<template>
    <div class="layout-padding">
        <div class="layout-padding-view layout-padding-auto">
            <el-card shadow="hover">
                <div class="app-search mb15">
                    <el-input v-model="state.tableData.param.name" size="default" placeholder="请输入实例名称" style="max-width: 180px" clearable> </el-input>
                    <el-select v-model="state.tableData.param.type" size="default" placeholder="数据库类型" style="max-width: 130px; margin-left: 10px;" clearable>
                        <el-option label="MySQL" value="mysql" />
                        <el-option label="PostgreSQL" value="postgres" />
                        <el-option label="Redis" value="redis" />
                    </el-select>
                    <el-select v-model="state.tableData.param.enabled" size="default" placeholder="启用状态" style="max-width: 120px; margin-left: 10px;" clearable>
                        <el-option label="启用" value="1" />
                        <el-option label="停用" value="0" />
                    </el-select>
                    <el-button size="default" plain type="primary" class="ml10" @click="getTableData()">
                        <el-icon><ele-Search /></el-icon>查询
                    </el-button>
                    <el-button size="default" plain type="info" class="ml10" @click="resetTableData()">
                        <el-icon><ele-Refresh /></el-icon>重置
                    </el-button>
                    <el-button size="default" plain type="success" class="ml10" v-auths="['database:instance:add']" @click="onOpenAdd()">
                        <el-icon><ele-FolderAdd /></el-icon>新增实例
                    </el-button>
                </div>
                <el-table :data="state.tableData.data" v-loading="state.tableData.loading" style="width: 100%">
                    <el-table-column prop="id" label="ID" width="60" />
                    <el-table-column prop="name" label="实例名称" min-width="140" show-overflow-tooltip></el-table-column>
                    <el-table-column prop="type" label="类型" width="110">
                        <template #default="scope">
                            <el-tag size="small" :type="typeTag(scope.row.type)">{{ typeName(scope.row.type) }}</el-tag>
                        </template>
                    </el-table-column>
                    <el-table-column label="地址" min-width="180">
                        <template #default="scope">{{ scope.row.host }}:{{ scope.row.port }}</template>
                    </el-table-column>
                    <el-table-column prop="database" label="库名" width="120" show-overflow-tooltip>
                        <template #default="scope">{{ scope.row.database || '—' }}</template>
                    </el-table-column>
                    <el-table-column prop="status" label="连通性" width="100">
                        <template #default="scope">
                            <el-tag v-if="scope.row.status === 'online'" type="success" size="small">在线</el-tag>
                            <el-tag v-else-if="scope.row.status === 'offline'" type="danger" size="small">离线</el-tag>
                            <el-tag v-else type="info" size="small">未检测</el-tag>
                        </template>
                    </el-table-column>
                    <el-table-column prop="enabled" label="启用" width="80">
                        <template #default="scope">
                            <el-switch
                                v-model="scope.row.enabled"
                                inline-prompt active-text="启" active-value="1"
                                inactive-text="禁" inactive-value="0"
                                v-auths="['database:instance:toggle']"
                                @click="onToggle(scope.row)">
                            </el-switch>
                        </template>
                    </el-table-column>
                    <el-table-column label="操作" width="240" fixed="right">
                        <template #default="scope">
                            <el-button size="small" text type="success" v-auths="['database:instance:test']" :loading="testingId === scope.row.id" @click="onTest(scope.row)">测试连接</el-button>
                            <el-button size="small" text type="primary" v-auths="['database:instance:edit']" @click="onOpenEdit(scope.row)">修改</el-button>
                            <el-button size="small" text type="danger" v-auths="['database:instance:delete']" @click="onRowDel(scope.row)">删除</el-button>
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
                    :total="state.tableData.total" />
            </el-card>
            <InstanceDialog ref="dialogRef" @refresh="getTableData()" />
        </div>
    </div>
</template>

<script setup lang="ts" name="databaseInstanceIndex">
import { defineAsyncComponent, onMounted, reactive, ref } from 'vue';
import { useDatabaseApi } from '/@/api/database';
import { DbInstanceState, RowDbInstanceType } from '/@/types/views';
import { ElMessage, ElMessageBox } from 'element-plus';

const InstanceDialog = defineAsyncComponent(() => import('/@/views/database/instance/dialog.vue'));
const databaseApi = useDatabaseApi();
const dialogRef = ref();
const testingId = ref(0);

const state = reactive<DbInstanceState>({
    tableData: {
        data: [], total: 0, loading: false,
        param: { pageNum: 1, pageSize: 10 },
    },
});

const typeName = (type: string) => ({ mysql: 'MySQL', postgres: 'PostgreSQL', redis: 'Redis' }[type] || type);
const typeTag = (type: string) => ({ mysql: 'primary', postgres: 'warning', redis: 'danger' }[type] || 'info');

const buildQuery = (param: Record<string, any>) => {
    const query: Record<string, any> = {};
    Object.keys(param).forEach((key) => {
        const val = param[key];
        if (val !== undefined && val !== null && val !== '') query[key] = val;
    });
    return query;
};

const resetTableData = () => {
    state.tableData.param.name = '';
    state.tableData.param.type = '';
    state.tableData.param.enabled = '';
    state.tableData.param.pageNum = 1;
    getTableData();
};

const getTableData = async () => {
    state.tableData.loading = true;
    try {
        const res = await databaseApi.getInstancePage(buildQuery(state.tableData.param));
        if (res && res.code == 200) {
            state.tableData.data = res.data || [];
            state.tableData.total = res.total || 0;
        }
    } finally {
        state.tableData.loading = false;
    }
};

onMounted(getTableData);

const onHandleCurrentChange = (val: number) => {
    state.tableData.param.pageNum = val;
    getTableData();
};
const onHandleSizeChange = (val: number) => {
    state.tableData.param.pageSize = val;
    getTableData();
};

const onOpenAdd = () => dialogRef.value.openDialog('add');
const onOpenEdit = (row: RowDbInstanceType) => dialogRef.value.openDialog('edit', row);

const onToggle = (row: RowDbInstanceType) => {
    databaseApi.toggleInstance({ id: row.id, enabled: row.enabled }).then((res) => {
        if (res && res.code == 200) {
            ElMessage.success('修改成功');
            getTableData();
        }
    });
};

const onTest = async (row: RowDbInstanceType) => {
    testingId.value = row.id;
    try {
        const res = await databaseApi.testInstance({ id: row.id });
        if (res && res.code == 200) {
            ElMessage.success(`连接成功，耗时 ${res.data?.durationMs ?? 0} ms`);
            getTableData();
        }
    } finally {
        testingId.value = 0;
    }
};

const onRowDel = (row: RowDbInstanceType) => {
    ElMessageBox.confirm(`此操作将删除数据库实例：“${row.name}”，是否继续?`, '提示', {
        confirmButtonText: '确认', cancelButtonText: '取消', type: 'warning',
    })
        .then(() => databaseApi.deleteInstance({ id: row.id }).then((res) => {
            if (res && res.code == 200) {
                ElMessage.success('删除成功');
                getTableData();
            }
        }))
        .catch(() => {});
};
</script>

<style scoped lang="scss">
.layout-padding-view { overflow-y: auto; }
:deep(.el-card) { height: 100%; display: flex; flex-direction: column; }
:deep(.el-card__body) { flex: 1; overflow-y: auto; display: flex; flex-direction: column; }
</style>
