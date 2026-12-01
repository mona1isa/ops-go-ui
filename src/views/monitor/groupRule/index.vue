<template>
    <div class="layout-padding">
        <div class="layout-padding-view layout-padding-auto">
            <el-card shadow="hover">
            <div class="app-search mb15">
                <el-input v-model="state.tableData.param.name" size="default" placeholder="请输入规则名称" style="max-width: 180px" clearable> </el-input>
                <el-select v-model="state.tableData.param.logic" size="default" placeholder="聚合逻辑" style="max-width: 120px; margin-left: 10px;" clearable>
                    <el-option label="AND" value="AND" />
                    <el-option label="OR" value="OR" />
                </el-select>
                <el-select v-model="state.tableData.param.muted" size="default" placeholder="静音状态" style="max-width: 120px; margin-left: 10px;" clearable>
                    <el-option label="已静音" value="1" />
                    <el-option label="未静音" value="0" />
                </el-select>
                <el-select v-model="state.tableData.param.enabled" size="default" placeholder="启用状态" style="max-width: 120px; margin-left: 10px;" clearable>
                    <el-option label="启用" value="1" />
                    <el-option label="停用" value="0" />
                </el-select>

                <el-button size="default" plain type="primary" class="ml10" @click="getTableData()">
                    <el-icon>
                        <ele-Search />
                    </el-icon>
                    查询
                </el-button>
                <el-button size="default" plain type="info" class="ml10" @click="resetTableData()">
                    <el-icon>
                        <ele-Refresh />
                    </el-icon>
                    重置
                </el-button>
                <el-button size="default" plain type="success" class="ml10" v-auths="['monitor:groupRule:add']" @click="onOpenAddRule()">
                    <el-icon>
                        <ele-FolderAdd />
                    </el-icon>
                    新增组合规则
                </el-button>
            </div>
            <el-table :data="state.tableData.data" v-loading="state.tableData.loading" style="width: 100%">
                <el-table-column prop="id" label="ID" width="60" />
                <el-table-column prop="name" label="规则名称" min-width="140" show-overflow-tooltip></el-table-column>
                <el-table-column prop="logic" label="逻辑" width="90">
                    <template #default="scope">
                        <el-tag :type="logicTag(scope.row.logic)" size="small">{{ logicLabel(scope.row.logic) }}</el-tag>
                    </template>
                </el-table-column>
                <el-table-column prop="ruleIds" label="子规则" min-width="180" show-overflow-tooltip>
                    <template #default="scope">{{ ruleNames(scope.row.ruleIds) }}</template>
                </el-table-column>
                <el-table-column prop="severity" label="级别" width="80">
                    <template #default="scope">
                        <el-tag :type="severityTag(scope.row.severity)" size="small">{{ severityName(scope.row.severity) }}</el-tag>
                    </template>
                </el-table-column>
                <el-table-column prop="forSec" label="持续" width="80">
                    <template #default="scope">{{ scope.row.forSec > 0 ? scope.row.forSec + ' 秒' : '即时' }}</template>
                </el-table-column>
                <el-table-column prop="cooldownSec" label="冷却" width="80">
                    <template #default="scope">{{ scope.row.cooldownSec }} 秒</template>
                </el-table-column>
                <el-table-column label="静默" width="130">
                    <template #default="scope">
                        <el-tag v-if="scope.row.silenceUntil * 1000 > Date.now()" type="warning" size="small">静默至 {{ dayjs(scope.row.silenceUntil * 1000).format('MM-DD HH:mm') }}</el-tag>
                        <span v-else>—</span>
                    </template>
                </el-table-column>
                <el-table-column prop="muted" label="静音" width="70">
                    <template #default="scope">
                        <el-tag v-if="scope.row.muted === '1'" type="info" size="small">静音</el-tag>
                        <span v-else>—</span>
                    </template>
                </el-table-column>
                <el-table-column prop="channelIds" label="通知渠道" width="150" show-overflow-tooltip>
                    <template #default="scope">{{ channelNames(scope.row.channelIds) }}</template>
                </el-table-column>
                <el-table-column prop="enabled" label="启用" width="80">
                    <template #default="scope">
                        <el-switch
                            v-model="scope.row.enabled"
                            inline-prompt active-text="启" active-value="1"
                            inactive-text="禁" inactive-value="0"
                            v-auths="['monitor:groupRule:toggle']"
                            @click="onToggle(scope.row)">
                        </el-switch>
                    </template>
                </el-table-column>
                <el-table-column label="操作" width="210" fixed="right">
                    <template #default="scope">
                        <el-button size="small" text type="primary" v-auths="['monitor:groupRule:edit']" @click="onOpenEditRule(scope.row)">修改</el-button>
                        <el-button size="small" text type="warning" v-auths="['monitor:groupRule:silence']" @click="onOpenSilenceDialog(scope.row)">静默</el-button>
                        <el-button size="small" text type="danger" v-auths="['monitor:groupRule:delete']" @click="onRowDel(scope.row)">删除</el-button>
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
            >
            </el-pagination>
            </el-card>
            <GroupRuleDialog ref="ruleDialogRef" @refresh="getTableData()" />

            <!-- 告警静默 -->
            <el-dialog v-model="silenceDialog.visible" title="告警静默" width="420px">
                <div class="mb15">规则：{{ silenceDialog.ruleName }}</div>
                <el-form label-width="90px">
                    <el-form-item label="静默时长" v-if="!silenceDialog.disabled">
                        <el-select v-model="silenceDialog.seconds" class="w100">
                            <el-option label="5 分钟" :value="300" />
                            <el-option label="30 分钟" :value="1800" />
                            <el-option label="1 小时" :value="3600" />
                            <el-option label="6 小时" :value="21600" />
                            <el-option label="24 小时" :value="86400" />
                        </el-select>
                    </el-form-item>
                    <el-form-item label="解除静默">
                        <el-switch v-model="silenceDialog.disabled"></el-switch>
                    </el-form-item>
                </el-form>
                <template #footer>
                    <el-button @click="silenceDialog.visible = false">取消</el-button>
                    <el-button type="primary" @click="submitSilence">确定</el-button>
                </template>
            </el-dialog>
        </div>
    </div>
</template>

<script setup lang="ts" name="monitorGroupRuleIndex">
import { defineAsyncComponent, onMounted, reactive, ref } from 'vue';
import { useMonitorApi } from '/@/api/monitor';
import { MonitorGroupRuleState, RowMonitorGroupRuleType } from '/@/types/views';
import { ElMessage, ElMessageBox, dayjs } from 'element-plus';
import { logicLabel, logicTag } from '/@/views/monitor/groupRule/dict';

const GroupRuleDialog = defineAsyncComponent(() => import('/@/views/monitor/groupRule/dialog.vue'));

const monitorApi = useMonitorApi();

const ruleDialogRef = ref();

const channelList = ref<any[]>([]);
const ruleNameMap = ref<Record<number, string>>({});

const state = reactive<MonitorGroupRuleState>({
    tableData: {
        data: [],
        total: 0,
        loading: false,
        param: {
            pageNum: 1,
            pageSize: 10,
        },
    },
});

const silenceDialog = reactive({
    visible: false,
    id: 0,
    ruleName: '',
    seconds: 1800,
    disabled: false,
});

const severityName = (severity: number) => {
    const names: Record<number, string> = { 1: '紧急', 2: '警告', 3: '提醒' };
    return names[severity] || '未知';
};

const severityTag = (severity: number) => {
    const tags: Record<number, string> = { 1: 'danger', 2: 'warning', 3: 'info' };
    return tags[severity] || 'info';
};

const ruleNames = (ruleIds: string) => {
    if (!ruleIds) return '—';
    return ruleIds
        .split(',')
        .filter(Boolean)
        .map((id) => ruleNameMap.value[Number(id.trim())] || `#${id.trim()}`)
        .join('、');
};

const channelNames = (channelIds: string) => {
    if (!channelIds) return '未配置';
    return channelIds
        .split(',')
        .filter(Boolean)
        .map((id) => {
            const found = channelList.value.find((item) => String(item.id) === id.trim());
            return found ? found.name : `#${id.trim()}`;
        })
        .join('、');
};

// 剔除空筛选字段（后端指针类型字段传空字符串会 400）
const buildQuery = (param: Record<string, any>) => {
    const query: Record<string, any> = {};
    Object.keys(param).forEach((key) => {
        const val = param[key];
        if (val !== undefined && val !== null && val !== '') {
            query[key] = val;
        }
    });
    return query;
};

const resetTableData = () => {
    state.tableData.param.name = '';
    state.tableData.param.logic = '';
    state.tableData.param.muted = '';
    state.tableData.param.enabled = '';
    state.tableData.param.pageNum = 1;
    getTableData();
};

const getTableData = async () => {
    state.tableData.loading = true;
    try {
        const res = await monitorApi.getGroupRulePage(buildQuery(state.tableData.param));
        if (res && res.code == 200) {
            state.tableData.data = res.data || [];
            state.tableData.total = res.total || 0;
        }
    } finally {
        state.tableData.loading = false;
    }
};

const loadOptions = async () => {
    try {
        const [channels, rulesRes] = await Promise.all([
            monitorApi.getChannelOptions(),
            monitorApi.getRulePage({ pageNum: 1, pageSize: 500 }),
        ]);
        if (channels && channels.code == 200) {
            channelList.value = channels.data || [];
        }
        if (rulesRes && rulesRes.code == 200) {
            const map: Record<number, string> = {};
            (rulesRes.data || []).forEach((item: any) => {
                map[item.id] = item.name;
            });
            ruleNameMap.value = map;
        }
    } catch (error) {
        // 下拉数据拉取失败时降级显示 ID
    }
};

onMounted(() => {
    getTableData();
    loadOptions();
});

const onHandleCurrentChange = (val: number) => {
    state.tableData.param.pageNum = val;
    getTableData();
};

const onHandleSizeChange = (val: number) => {
    state.tableData.param.pageSize = val;
    getTableData();
};

const onToggle = (row: RowMonitorGroupRuleType) => {
    monitorApi.toggleGroupRule({ id: row.id, enabled: row.enabled }).then((res) => {
        if (res && res.code == 200) {
            ElMessage.success('修改成功');
            getTableData();
        }
    });
};

const onOpenAddRule = () => {
    ruleDialogRef.value.openDialog('add');
};

const onOpenEditRule = (row: RowMonitorGroupRuleType) => {
    ruleDialogRef.value.openDialog('edit', row);
};

// 静默
const onOpenSilenceDialog = (row: RowMonitorGroupRuleType) => {
    silenceDialog.id = row.id;
    silenceDialog.ruleName = row.name;
    silenceDialog.seconds = 1800;
    silenceDialog.disabled = false;
    silenceDialog.visible = true;
};

const submitSilence = async () => {
    const res = await monitorApi.silenceGroupRule({
        id: silenceDialog.id,
        seconds: silenceDialog.disabled ? 0 : silenceDialog.seconds,
        disabled: silenceDialog.disabled,
    });
    if (res && res.code == 200) {
        ElMessage.success(silenceDialog.disabled ? '已解除静默' : '静默设置成功');
        silenceDialog.visible = false;
        getTableData();
    }
};

const onRowDel = (row: RowMonitorGroupRuleType) => {
    ElMessageBox.confirm(`此操作将删除组合告警规则：“${row.name}”，是否继续?`, '提示', {
        confirmButtonText: '确认',
        cancelButtonText: '取消',
        type: 'warning',
    })
        .then(() => {
            monitorApi.deleteGroupRule({ id: row.id }).then((res) => {
                if (res && res.code == 200) {
                    ElMessage.success('删除成功');
                    getTableData();
                }
            });
        })
        .catch(() => {});
};
</script>

<style scoped lang="scss">
.layout-padding-view {
    overflow-y: auto;
}

:deep(.el-card) {
    height: 100%;
    display: flex;
    flex-direction: column;
}

:deep(.el-card__body) {
    flex: 1;
    overflow-y: auto;
    display: flex;
    flex-direction: column;
}
</style>
