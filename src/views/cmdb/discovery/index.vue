<template>
    <div class="layout-padding">
        <div class="layout-padding-view layout-padding-auto">
            <el-card shadow="hover">
                <el-tabs v-model="state.source" @tab-change="onSourceChange">
                    <el-tab-pane label="SSH 主机指纹" name="ssh" />
                    <el-tab-pane label="网段扫描" name="network" />
                    <el-tab-pane label="SNMP 设备" name="snmp" />
                </el-tabs>

                <el-form label-width="110px" class="mb15">
                    <el-form-item label="选择主机" v-if="state.source === 'ssh'">
                        <el-select v-model="state.ssh.instanceIds" multiple filterable placeholder="请选择纳管主机" class="w100" style="max-width: 600px" @change="onHostsChange">
                            <el-option v-for="item in instanceOptions" :key="item.id" :label="`${item.name}（${item.ip}）`" :value="item.id" />
                        </el-select>
                    </el-form-item>
                    <el-form-item label="使用凭证" v-if="state.source === 'ssh' && state.ssh.instanceIds.length">
                        <div class="host-key-table">
                            <div class="host-key-row" v-for="hostId in state.ssh.instanceIds" :key="hostId">
                                <span class="host-key-name">{{ hostName(hostId) }}</span>
                                <el-select v-model="state.ssh.keyIds[hostId]" placeholder="选择凭证（默认自动）" clearable size="small" style="width: 260px">
                                    <el-option v-for="k in sshKeysOf(hostId)" :key="k.id" :label="`${k.name}（${k.type === 2 ? '密钥' : '密码'} / ${k.protocol || 'SSH'}）`" :value="k.id" />
                                </el-select>
                            </div>
                        </div>
                        <div class="form-tip">若某主机绑定了多个凭证，请指定用于 SSH 采集的凭证；留空则自动选择第一个可用 SSH 凭证。</div>
                    </el-form-item>
                    <el-form-item label="IP 网段" v-if="state.source === 'network'">
                        <el-input v-model="state.network.ipRanges" type="textarea" :rows="2" placeholder="支持 CIDR（192.168.1.0/24）、范围（192.168.1.1-100）或单个 IP，多个用逗号分隔，单次最多 256 个 IP" style="max-width: 600px" />
                    </el-form-item>
                    <template v-if="state.source === 'snmp'">
                        <el-form-item label="目标地址">
                            <el-input v-model="state.snmp.targets" type="textarea" :rows="2" placeholder="每行一个 IP 或 IP:端口，如 192.168.1.1 或 192.168.1.2:161" style="max-width: 600px" />
                        </el-form-item>
                        <el-form-item label="Community">
                            <el-input v-model="state.snmp.community" type="password" show-password placeholder="SNMP v2c 团体字（仅存于任务配置，接口返回掩码）" style="max-width: 320px" />
                        </el-form-item>
                    </template>
                    <el-form-item>
                        <el-button type="primary" v-auths="['cmdb:discovery:create']" :loading="state.creating" @click="onCreate">开始发现</el-button>
                        <span class="form-tip ml10">发现结果仅作预览，需手动确认后导入资产台账。</span>
                    </el-form-item>
                </el-form>

                <el-divider content-position="left">发现任务</el-divider>
                <el-table :data="state.tasks" v-loading="state.taskLoading" style="width: 100%" size="small" highlight-current-row @current-change="onTaskSelect">
                    <el-table-column prop="id" label="ID" width="60" />
                    <el-table-column prop="source" label="来源" width="110">
                        <template #default="scope">{{ sourceName(scope.row.source) }}</template>
                    </el-table-column>
                    <el-table-column prop="status" label="状态" width="100">
                        <template #default="scope">
                            <el-tag :type="statusTag(scope.row.status)" size="small">{{ statusName(scope.row.status) }}</el-tag>
                        </template>
                    </el-table-column>
                    <el-table-column prop="foundCount" label="发现数" width="90" />
                    <el-table-column label="开始时间" width="160">
                        <template #default="scope">{{ scope.row.startedAt ? dayjs(scope.row.startedAt * 1000).format('MM-DD HH:mm:ss') : '—' }}</template>
                    </el-table-column>
                    <el-table-column prop="targetConfig" label="目标配置" min-width="200" show-overflow-tooltip />
                    <el-table-column prop="error" label="部分失败" min-width="160" show-overflow-tooltip />
                    <el-table-column label="操作" width="100" fixed="right">
                        <template #default="scope">
                            <el-button size="small" text type="danger" v-auths="['cmdb:discovery:delete']" @click="onDelete(scope.row)">删除</el-button>
                        </template>
                    </el-table-column>
                </el-table>

                <el-divider content-position="left">发现结果（选中后导入）</el-divider>
                <div class="app-search mb10">
                    <el-button size="default" plain type="success" v-auths="['cmdb:discovery:import']" :disabled="selectedResults.length === 0 || !state.currentTaskId" @click="onImport">
                        导入选中（{{ selectedResults.length }}）
                    </el-button>
                    <span class="form-tip ml10">请先在上表点击一个任务查看其发现结果。</span>
                </div>
                <el-table :data="state.results" v-loading="state.resultLoading" style="width: 100%" size="small" @selection-change="onSelectionChange">
                    <el-table-column type="selection" width="50" :selectable="(row: any) => row.status !== 'imported'" />
                    <el-table-column prop="ip" label="IP" width="140" />
                    <el-table-column prop="name" label="名称" min-width="160" show-overflow-tooltip />
                    <el-table-column prop="modelType" label="模型" width="110">
                        <template #default="scope">{{ modelName(scope.row.modelType) }}</template>
                    </el-table-column>
                    <el-table-column prop="status" label="状态" width="100">
                        <template #default="scope">
                            <el-tag :type="resultTag(scope.row.status)" size="small">{{ resultName(scope.row.status) }}</el-tag>
                        </template>
                    </el-table-column>
                    <el-table-column prop="detail" label="发现详情" min-width="220" show-overflow-tooltip />
                    <el-table-column prop="assetId" label="资产ID" width="80">
                        <template #default="scope">{{ scope.row.assetId || '—' }}</template>
                    </el-table-column>
                </el-table>
            </el-card>
        </div>
    </div>
</template>

<script setup lang="ts" name="cmdbDiscoveryIndex">
import { onBeforeUnmount, onMounted, reactive, ref } from 'vue';
import { useCmdbApi } from '/@/api/cmdb';
import { useInstanceApi } from '/@/api/instance';
import { RowCmdbDiscoveryTaskType, RowCmdbDiscoveryResultType } from '/@/types/views';
import { ElMessage, ElMessageBox, dayjs } from 'element-plus';

const cmdbApi = useCmdbApi();
const instanceApi = useInstanceApi();
const selectedResults = ref<RowCmdbDiscoveryResultType[]>([]);
const instanceOptions = ref<any[]>([]);
let pollTimer: number | undefined;

const state = reactive({
    source: 'ssh',
    creating: false,
    taskLoading: false,
    resultLoading: false,
    tasks: [] as RowCmdbDiscoveryTaskType[],
    results: [] as RowCmdbDiscoveryResultType[],
    currentTaskId: 0,
    ssh: { instanceIds: [] as number[], keyIds: {} as Record<number, number> },
    network: { ipRanges: '' },
    snmp: { targets: '', community: '' },
});

const sourceName = (source: string) => ({ ssh: 'SSH 指纹', network: '网段扫描', snmp: 'SNMP' }[source] || source);
const statusName = (status: string) => ({ running: '进行中', success: '成功', partial: '部分成功', failed: '失败' }[status] || status);
const statusTag = (status: string) => ({ running: 'warning', success: 'success', partial: 'warning', failed: 'danger' }[status] || 'info');
const resultName = (status: string) => ({ new: '新发现', updated: '可能已存在', skipped: '重复跳过', imported: '已导入' }[status] || status);
const resultTag = (status: string) => ({ new: 'success', updated: 'warning', skipped: 'info', imported: 'primary' }[status] || 'info');
const modelName = (type: string) => ({ server: '服务器', network: '网络设备', database: '数据库', middleware: '中间件', domain: '域名', ssl: '证书' }[type] || type);

const loadInstances = async () => {
    try {
        const res = await instanceApi.getInstanceList({});
        if (res && res.code == 200) instanceOptions.value = res.data || [];
    } catch (error) { /* 降级为空 */ }
};

const hostName = (id: number) => instanceOptions.value.find((h: any) => h.id === id)?.name || `#${id}`;
// 只展示 SSH 协议凭证（RDP 等不能用于 SSH 采集）
const sshKeysOf = (hostId: number) => {
    const host = instanceOptions.value.find((h: any) => h.id === hostId);
    return (host?.bindingKeys || []).filter((k: any) => !k.protocol || k.protocol.toUpperCase() === 'SSH');
};
// 主机选择变化时，为新选中的主机预设第一个 SSH 凭证，移除已取消主机的配置
const onHostsChange = (ids: number[]) => {
    const next: Record<number, number> = {};
    ids.forEach((id) => {
        const keys = sshKeysOf(id);
        next[id] = state.ssh.keyIds[id] || (keys.length ? keys[0].id : 0);
    });
    state.ssh.keyIds = next;
};

const loadTasks = async () => {
    state.taskLoading = true;
    try {
        const res = await cmdbApi.getDiscoveryPage({ pageNum: 1, pageSize: 100 });
        if (res && res.code == 200) state.tasks = res.data || [];
    } finally { state.taskLoading = false; }
};

const loadResults = async (taskId: number) => {
    if (!taskId) {
        state.results = [];
        return;
    }
    state.resultLoading = true;
    try {
        const res = await cmdbApi.getDiscoveryResults({ id: taskId, pageNum: 1, pageSize: 200 });
        if (res && res.code == 200) state.results = res.data || [];
    } finally { state.resultLoading = false; }
};

const onSourceChange = () => {
    selectedResults.value = [];
};

const onTaskSelect = (row: RowCmdbDiscoveryTaskType) => {
    if (!row) return;
    state.currentTaskId = row.id;
    loadResults(row.id);
};

const onCreate = async () => {
    let config: Record<string, any> = {};
    if (state.source === 'ssh') {
        if (state.ssh.instanceIds.length === 0) {
            ElMessage.warning('请选择至少一台纳管主机');
            return;
        }
        config = { instanceIds: state.ssh.instanceIds, keyIds: state.ssh.keyIds };
    } else if (state.source === 'network') {
        const ranges = state.network.ipRanges.split(/[,，\n]/).map((s) => s.trim()).filter(Boolean);
        if (ranges.length === 0) {
            ElMessage.warning('请填写 IP 网段');
            return;
        }
        config = { ipRanges: ranges };
    } else {
        const targets = state.snmp.targets.split(/[,，\n]/).map((s) => s.trim()).filter(Boolean);
        if (targets.length === 0 || !state.snmp.community) {
            ElMessage.warning('请填写 SNMP 目标与 community');
            return;
        }
        config = { targets, community: state.snmp.community };
    }
    state.creating = true;
    try {
        const res = await cmdbApi.createDiscovery({ source: state.source, targetConfig: JSON.stringify(config) });
        if (res && res.code == 200) {
            ElMessage.success('发现任务已创建，正在后台执行');
            await loadTasks();
            state.currentTaskId = res.data?.taskId || 0;
            startPolling();
        }
    } finally { state.creating = false; }
};

const startPolling = () => {
    if (pollTimer) window.clearInterval(pollTimer);
    pollTimer = window.setInterval(async () => {
        await loadTasks();
        if (state.currentTaskId) await loadResults(state.currentTaskId);
        const current = state.tasks.find((t) => t.id === state.currentTaskId);
        if (current && current.status !== 'running') {
            window.clearInterval(pollTimer);
            pollTimer = undefined;
            ElMessage.info(`任务结束：${statusName(current.status)}，发现 ${current.foundCount} 项`);
        }
    }, 3000);
};

const onSelectionChange = (rows: RowCmdbDiscoveryResultType[]) => {
    selectedResults.value = rows;
};

const onImport = async () => {
    if (!state.currentTaskId) return;
    const ids = selectedResults.value.map((r) => r.id);
    const res = await cmdbApi.importDiscovery({ id: state.currentTaskId, resultIds: ids });
    if (res && res.code == 200) {
        ElMessage.success(`已导入 ${res.data?.imported ?? 0} 项资产`);
        loadResults(state.currentTaskId);
    }
};

const onDelete = (row: RowCmdbDiscoveryTaskType) => {
    ElMessageBox.confirm(`删除发现任务 #${row.id} 及其结果？`, '提示', { type: 'warning' })
        .then(() => cmdbApi.deleteDiscovery({ id: row.id }).then((res) => {
            if (res && res.code == 200) {
                ElMessage.success('删除成功');
                if (state.currentTaskId === row.id) state.currentTaskId = 0;
                loadTasks();
                loadResults(0);
            }
        })).catch(() => {});
};

onMounted(() => {
    loadTasks();
    loadInstances();
    if (state.tasks.some((t) => t.status === 'running')) startPolling();
});

onBeforeUnmount(() => {
    if (pollTimer) window.clearInterval(pollTimer);
});
</script>

<style scoped lang="scss">
.layout-padding-view { overflow-y: auto; }
:deep(.el-card) { height: 100%; display: flex; flex-direction: column; }
:deep(.el-card__body) { flex: 1; overflow-y: auto; display: flex; flex-direction: column; }
.form-tip { font-size: 12px; color: var(--el-text-color-secondary); }
.host-key-table { width: 100%; max-width: 600px; border: 1px solid var(--el-border-color-lighter); border-radius: 4px; padding: 6px 10px; }
.host-key-row { display: flex; align-items: center; gap: 12px; padding: 4px 0; }
.host-key-name { width: 140px; font-size: 13px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
</style>
