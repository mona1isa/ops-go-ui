<template>
    <div class="layout-padding">
        <div class="layout-padding-view layout-padding-auto">
            <el-card shadow="hover">
                <el-tabs v-model="state.activeTab">
                    <el-tab-pane label="备份策略" name="policy">
                        <div class="app-search mb15">
                            <el-select v-model="state.policyParam.instanceId" size="default" placeholder="全部实例" style="max-width: 220px" clearable filterable @visible-change="onInstanceDropdown">
                                <el-option v-for="item in options" :key="item.id" :label="item.name" :value="item.id" />
                            </el-select>
                            <el-button size="default" plain type="primary" class="ml10" @click="getPolicies()">
                                <el-icon><ele-Search /></el-icon>查询
                            </el-button>
                            <el-button size="default" plain type="success" class="ml10" v-auths="['database:backup:policy-add']" @click="onOpenPolicy()">
                                <el-icon><ele-FolderAdd /></el-icon>新增策略
                            </el-button>
                        </div>
                        <el-table :data="state.policies" v-loading="state.policyLoading" style="width: 100%" size="small">
                            <el-table-column prop="id" label="ID" width="60" />
                            <el-table-column label="数据库实例" min-width="160">
                                <template #default="scope">{{ instanceName(scope.row.instanceId) }}</template>
                            </el-table-column>
                            <el-table-column prop="intervalSec" label="备份间隔" width="110">
                                <template #default="scope">{{ formatInterval(scope.row.intervalSec) }}</template>
                            </el-table-column>
                            <el-table-column prop="retainDays" label="保留天数" width="100" />
                            <el-table-column label="上次备份" width="160">
                                <template #default="scope">{{ scope.row.lastRunAt ? dayjs(scope.row.lastRunAt * 1000).format('MM-DD HH:mm') : '未执行' }}</template>
                            </el-table-column>
                            <el-table-column prop="enabled" label="启用" width="80">
                                <template #default="scope">
                                    <el-switch v-model="scope.row.enabled" inline-prompt active-text="启" active-value="1" inactive-text="禁" inactive-value="0"
                                        v-auths="['database:backup:policy-toggle']" @click="onTogglePolicy(scope.row)" />
                                </template>
                            </el-table-column>
                            <el-table-column label="操作" width="230" fixed="right">
                                <template #default="scope">
                                    <el-button size="small" text type="primary" v-auths="['database:backup:policy-edit']" @click="onOpenPolicy(scope.row)">修改</el-button>
                                    <el-button size="small" text type="success" v-auths="['database:backup:run']" :loading="runningId === scope.row.instanceId" @click="onRun(scope.row.instanceId)">立即备份</el-button>
                                    <el-button size="small" text type="danger" v-auths="['database:backup:policy-delete']" @click="onDelPolicy(scope.row)">删除</el-button>
                                </template>
                            </el-table-column>
                        </el-table>
                    </el-tab-pane>

                    <el-tab-pane label="备份记录" name="record">
                        <el-table :data="state.records" v-loading="state.recordLoading" style="width: 100%" size="small">
                            <el-table-column prop="id" label="ID" width="60" />
                            <el-table-column prop="instanceName" label="实例" width="140" show-overflow-tooltip />
                            <el-table-column prop="fileName" label="文件名" min-width="200" show-overflow-tooltip />
                            <el-table-column prop="sizeBytes" label="大小" width="100">
                                <template #default="scope">{{ formatSize(scope.row.sizeBytes) }}</template>
                            </el-table-column>
                            <el-table-column prop="status" label="状态" width="90">
                                <template #default="scope">
                                    <el-tag :type="statusTag(scope.row.status)" size="small">{{ statusName(scope.row.status) }}</el-tag>
                                </template>
                            </el-table-column>
                            <el-table-column prop="durationMs" label="耗时(ms)" width="90" />
                            <el-table-column prop="operator" label="触发人" width="90" />
                            <el-table-column prop="createdAt" label="时间" width="160" />
                            <el-table-column label="操作" width="200" fixed="right">
                                <template #default="scope">
                                    <el-button size="small" text type="primary" v-auths="['database:backup:restore-preview']" :disabled="scope.row.status !== 'success'" @click="onPreview(scope.row)">恢复预览</el-button>
                                    <el-button size="small" text type="warning" v-auths="['database:backup:download']" :disabled="scope.row.status !== 'success'" @click="onDownload(scope.row)">下载</el-button>
                                    <el-button size="small" text type="danger" v-auths="['database:backup:record-delete']" @click="onDelRecord(scope.row)">删除</el-button>
                                </template>
                            </el-table-column>
                        </el-table>
                    </el-tab-pane>
                </el-tabs>
            </el-card>

            <!-- 策略表单 -->
            <el-dialog v-model="policyDialog.visible" :title="policyDialog.title" width="520px">
                <el-form ref="policyFormRef" :rules="policyRules" :model="policyDialog.form" label-width="100px">
                    <el-form-item label="数据库实例" prop="instanceId">
                            <el-select v-model="policyDialog.form.instanceId" filterable placeholder="请选择数据库实例" class="w100" @visible-change="onInstanceDropdown">
                                <el-option v-for="item in options" :key="item.id" :label="item.name" :value="item.id" />
                            </el-select>
                    </el-form-item>
                    <el-form-item label="备份间隔" prop="intervalSec">
                        <el-input-number v-model="policyDialog.form.intervalSec" :min="60" :max="2592000" controls-position="right" class="w100" />
                        <div class="form-tip">秒，最小 60 秒</div>
                    </el-form-item>
                    <el-form-item label="保留天数" prop="retainDays">
                        <el-input-number v-model="policyDialog.form.retainDays" :min="1" :max="365" controls-position="right" class="w100" />
                    </el-form-item>
                    <el-form-item label="启用">
                        <el-switch v-model="policyDialog.form.enabled" active-value="1" inactive-value="0" />
                    </el-form-item>
                    <el-form-item label="备注">
                        <el-input v-model="policyDialog.form.remark" type="textarea" :rows="2" maxlength="500" />
                    </el-form-item>
                </el-form>
                <template #footer>
                    <el-button @click="policyDialog.visible = false">取消</el-button>
                    <el-button type="primary" @click="onSubmitPolicy">确定</el-button>
                </template>
            </el-dialog>

            <!-- 恢复预览：仅展示，不执行 -->
            <el-dialog v-model="previewDialog.visible" title="恢复预览（只读，不执行恢复）" width="800px">
                <el-alert type="warning" :closable="false" class="mb15" title="以下内容仅为备份文件片段，系统不会自动执行恢复。请在目标环境人工核对后操作。" />
                <pre class="preview-content">{{ previewDialog.content }}</pre>
                <template #footer>
                    <el-button @click="previewDialog.visible = false">关闭</el-button>
                </template>
            </el-dialog>
        </div>
    </div>
</template>

<script setup lang="ts" name="databaseBackupIndex">
import { onMounted, reactive, ref } from 'vue';
import { useDatabaseApi } from '/@/api/database';
import { RowDbBackupPolicyType, RowDbBackupRecordType } from '/@/types/views';
import { ElMessage, ElMessageBox, dayjs } from 'element-plus';

const databaseApi = useDatabaseApi();
const policyFormRef = ref();
const runningId = ref(0);
const options = ref<any[]>([]);

const state = reactive({
    activeTab: 'policy',
    policies: [] as RowDbBackupPolicyType[],
    records: [] as RowDbBackupRecordType[],
    policyLoading: false,
    recordLoading: false,
    policyParam: { pageNum: 1, pageSize: 100, instanceId: undefined as number | undefined },
});

const policyRules = reactive({
    instanceId: [{ required: true, message: '请选择数据库实例', trigger: 'change' }],
    intervalSec: [{ required: true, message: '请输入备份间隔', trigger: 'blur' }],
    retainDays: [{ required: true, message: '请输入保留天数', trigger: 'blur' }],
});

const policyDialog = reactive({
    visible: false, title: '',
    form: { id: 0, instanceId: undefined as number | undefined, intervalSec: 3600, retainDays: 7, enabled: '1', remark: '' },
});
const previewDialog = reactive({ visible: false, content: '' });

const instanceName = (id: number) => options.value.find((item) => item.id === id)?.name || `#${id}`;
const formatInterval = (sec: number) => sec >= 3600 ? `${(sec / 3600).toFixed(1)} 小时` : `${sec} 秒`;
const formatSize = (bytes: number) => {
    if (!bytes) return '—';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
};
const statusName = (status: string) => ({ success: '成功', failed: '失败', running: '进行中' }[status] || status);
const statusTag = (status: string) => ({ success: 'success', failed: 'danger', running: 'warning' }[status] || 'info');

const loadOptions = async () => {
    try {
        const res = await databaseApi.getInstanceOptions();
        if (res && res.code == 200) options.value = res.data || [];
    } catch (error) { /* 降级为空 */ }
};

// 下拉展开时刷新实例列表，保证新增/停用的实例即时可见
const onInstanceDropdown = (visible: boolean) => {
    if (visible) loadOptions();
};

const getPolicies = async () => {
    state.policyLoading = true;
    try {
        const query: Record<string, any> = {};
        if (state.policyParam.instanceId) query.instanceId = state.policyParam.instanceId;
        const res = await databaseApi.getBackupPolicyPage({ ...state.policyParam, ...query });
        if (res && res.code == 200) state.policies = res.data || [];
    } finally { state.policyLoading = false; }
};

const getRecords = async () => {
    state.recordLoading = true;
    try {
        const res = await databaseApi.getBackupRecordPage({ pageNum: 1, pageSize: 100 });
        if (res && res.code == 200) state.records = res.data || [];
    } finally { state.recordLoading = false; }
};

const onOpenPolicy = (row?: RowDbBackupPolicyType) => {
    if (row) {
        policyDialog.form = { ...row } as any;
        policyDialog.title = '编辑备份策略';
    } else {
        policyDialog.form = { id: 0, instanceId: undefined, intervalSec: 3600, retainDays: 7, enabled: '1', remark: '' };
        policyDialog.title = '新增备份策略';
    }
    policyDialog.visible = true;
};

const onSubmitPolicy = async () => {
    try {
        await policyFormRef.value?.validate();
        const data = { ...policyDialog.form };
        if (data.id) {
            await databaseApi.updateBackupPolicy(data);
            ElMessage.success('修改成功');
        } else {
            await databaseApi.addBackupPolicy(data);
            ElMessage.success('添加成功');
        }
        policyDialog.visible = false;
        getPolicies();
    } catch (error) { /* 校验未通过 */ }
};

const onTogglePolicy = (row: RowDbBackupPolicyType) => {
    databaseApi.toggleBackupPolicy({ id: row.id, enabled: row.enabled }).then((res) => {
        if (res && res.code == 200) ElMessage.success('修改成功');
    });
};

const onRun = async (instanceId: number) => {
    runningId.value = instanceId;
    try {
        const res = await databaseApi.runBackup({ instanceId });
        if (res && res.code == 200) {
            ElMessage.success('备份完成');
            getRecords();
            getPolicies();
        }
    } finally { runningId.value = 0; }
};

const onDelPolicy = (row: RowDbBackupPolicyType) => {
    ElMessageBox.confirm(`删除备份策略（不影响已生成的备份文件）？`, '提示', { type: 'warning' })
        .then(() => databaseApi.deleteBackupPolicy({ id: row.id }).then((res) => {
            if (res && res.code == 200) { ElMessage.success('删除成功'); getPolicies(); }
        })).catch(() => {});
};

const onDelRecord = (row: RowDbBackupRecordType) => {
    ElMessageBox.confirm(`删除备份记录及文件“${row.fileName}”？`, '提示', { type: 'warning' })
        .then(() => databaseApi.deleteBackupRecord({ id: row.id }).then((res) => {
            if (res && res.code == 200) { ElMessage.success('删除成功'); getRecords(); }
        })).catch(() => {});
};

const onPreview = async (row: RowDbBackupRecordType) => {
    const res = await databaseApi.restorePreview({ id: row.id });
    if (res && res.code == 200) {
        previewDialog.content = res.data?.content || '';
        previewDialog.visible = true;
    }
};

const onDownload = async (row: RowDbBackupRecordType) => {
    const res: any = await databaseApi.downloadBackup({ id: row.id });
    const blob = new Blob([res]);
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = row.fileName;
    link.click();
    window.URL.revokeObjectURL(url);
};

onMounted(() => {
    loadOptions();
    getPolicies();
    getRecords();
});
</script>

<style scoped lang="scss">
.layout-padding-view { overflow-y: auto; }
:deep(.el-card) { height: 100%; display: flex; flex-direction: column; }
:deep(.el-card__body) { flex: 1; overflow-y: auto; display: flex; flex-direction: column; }
.form-tip { font-size: 12px; color: var(--el-text-color-secondary); }
.preview-content { max-height: 60vh; overflow: auto; background: var(--el-fill-color-light); padding: 12px; font-size: 12px; white-space: pre-wrap; word-break: break-all; }
</style>
