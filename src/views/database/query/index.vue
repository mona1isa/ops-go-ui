<template>
    <div class="layout-padding">
        <div class="layout-padding-view layout-padding-auto">
            <el-card shadow="hover">
                <div class="app-search mb15">
                    <el-select v-model="state.instanceId" size="default" placeholder="请选择数据库实例" style="max-width: 260px" filterable clearable @visible-change="onInstanceDropdown" @change="onInstanceChange">
                        <el-option v-for="item in options" :key="item.id" :label="`${item.name}（${item.type}）`" :value="item.id" />
                    </el-select>
                    <el-tooltip v-if="state.currentDb" :content="switchHint" placement="top">
                        <el-tag size="default" type="info" class="ml10">
                            当前库：{{ currentDbLabel }}
                        </el-tag>
                    </el-tooltip>
                    <el-button size="default" plain type="primary" class="ml10" v-auths="['database:query:execute']" :loading="state.executing" @click="onExecute">
                        <el-icon><ele-VideoPlay /></el-icon>执行
                    </el-button>
                    <el-switch
                        v-if="canWrite"
                        v-model="state.allowWrite"
                        size="default"
                        class="ml10"
                        inline-prompt
                        active-text="允许写"
                        inactive-text="只读"
                        style="--el-switch-on-color: #f56c6c;"
                    />
                    <span v-else class="form-tip ml10">只读模式（无写权限）</span>
                    <span class="form-tip ml10">默认只读；写操作需管理员授权。结果最多返回 1000 行。</span>
                </div>

                <div class="editor-wrapper" :class="{ dark: isDarkTheme }">
                    <div class="editor-toolbar">
                        <el-radio-group v-model="isDarkTheme" size="small">
                            <el-radio-button :label="true">深色</el-radio-button>
                            <el-radio-button :label="false">浅色</el-radio-button>
                        </el-radio-group>
                    </div>
                    <codemirror v-model="state.sql" :extensions="extensions" placeholder="输入 SQL 或 Redis 命令，如：SELECT * FROM ops_instance LIMIT 10" />
                </div>

                <el-tabs v-model="state.activeTab" class="mt15">
                    <el-tab-pane label="执行结果" name="result">
                        <div v-if="state.result" class="result-meta">
                            <el-tag size="small" :type="state.result.message.startsWith('返回') || state.result.message === '执行成功' ? 'success' : 'info'">
                                {{ state.result.message || '执行完成' }}
                            </el-tag>
                            <span class="form-tip ml10">耗时 {{ state.result.durMs }} ms</span>
                        </div>
                        <el-table v-if="state.result && state.result.columns.length" :data="state.result.rows" style="width: 100%" max-height="480" border size="small">
                            <el-table-column v-for="col in state.result.columns" :key="col" :prop="col" :label="col" min-width="140" show-overflow-tooltip />
                        </el-table>
                        <el-empty v-else description="暂无执行结果" />
                    </el-tab-pane>
                    <el-tab-pane label="执行历史" name="history">
                        <div class="app-search mb10">
                            <el-select v-model="state.logParam.instanceId" size="default" placeholder="全部实例" style="max-width: 200px" clearable @visible-change="onInstanceDropdown">
                                <el-option v-for="item in options" :key="item.id" :label="item.name" :value="item.id" />
                            </el-select>
                            <el-select v-model="state.logParam.success" size="default" placeholder="执行结果" style="max-width: 120px; margin-left: 10px" clearable>
                                <el-option label="成功" value="1" />
                                <el-option label="失败" value="0" />
                            </el-select>
                            <el-input v-model="state.logParam.keyword" size="default" placeholder="SQL 关键字" style="max-width: 180px; margin-left: 10px" clearable />
                            <el-button size="default" plain type="primary" class="ml10" @click="getLogs()">查询</el-button>
                        </div>
                        <el-table :data="state.logs" v-loading="state.logLoading" style="width: 100%" size="small">
                            <el-table-column prop="id" label="ID" width="60" />
                            <el-table-column prop="instanceName" label="实例" width="130" show-overflow-tooltip />
                            <el-table-column prop="sqlText" label="SQL / 命令" min-width="240" show-overflow-tooltip />
                            <el-table-column prop="rowsCount" label="行数" width="70" />
                            <el-table-column prop="durationMs" label="耗时(ms)" width="90" />
                            <el-table-column prop="success" label="结果" width="80">
                                <template #default="scope">
                                    <el-tag :type="scope.row.success === '1' ? 'success' : 'danger'" size="small">{{ scope.row.success === '1' ? '成功' : '失败' }}</el-tag>
                                </template>
                            </el-table-column>
                            <el-table-column prop="errorMessage" label="错误信息" min-width="160" show-overflow-tooltip />
                            <el-table-column prop="createdAt" label="时间" width="160" />
                        </el-table>
                        <el-pagination
                            @size-change="onLogSizeChange"
                            @current-change="onLogCurrentChange"
                            class="mt15"
                            :pager-count="5"
                            :page-sizes="[10, 20, 30]"
                            v-model:current-page="state.logParam.pageNum"
                            background
                            v-model:page-size="state.logParam.pageSize"
                            layout="total, sizes, prev, pager, next, jumper"
                            :total="state.logTotal" />
                    </el-tab-pane>
                </el-tabs>
            </el-card>
        </div>
    </div>
</template>

<script setup lang="ts" name="databaseQueryIndex">
import { computed, onMounted, reactive, ref } from 'vue';
import { useDatabaseApi } from '/@/api/database';
import { DbQueryResultType, RowDbQueryLogType } from '/@/types/views';
import { ElMessage } from 'element-plus';
import { Codemirror } from 'vue-codemirror';
import { sql } from '@codemirror/legacy-modes/mode/sql';
import { StreamLanguage } from '@codemirror/language';
import { oneDark } from '@codemirror/theme-one-dark';
import { useUserInfo } from '/@/stores/userInfo';

const databaseApi = useDatabaseApi();
const userInfo = useUserInfo();
const canWrite = computed(() => {
    const infos: any = userInfo.userInfos;
    return infos && (Number(infos.id) === 1 || infos.username === 'admin' || (infos.authBtnList || []).includes('database:query:write'));
});
// 默认浅色：SQL 输入框（CodeMirror）默认使用浅色背景，用户可手动切深色
const isDarkTheme = ref(false);
const extensions = computed(() => {
    const base: any[] = [StreamLanguage.define(sql)];
    if (isDarkTheme.value) base.push(oneDark);
    return base;
});

const options = ref<any[]>([]);
const state = reactive({
    instanceId: undefined as number | undefined,
    currentDb: '',
    currentDbType: '',
    sql: 'SELECT 1',
    allowWrite: false,
    executing: false,
    activeTab: 'result',
    result: null as DbQueryResultType | null,
    logs: [] as RowDbQueryLogType[],
    logTotal: 0,
    logLoading: false,
    logParam: { pageNum: 1, pageSize: 10, instanceId: undefined as number | undefined, success: '', keyword: '' },
});

// 当前库标签：Redis 显示 DB 索引，其他类型显示库名
const currentDbLabel = computed(() => {
    if (state.currentDbType === 'redis') return `DB${state.currentDb}`;
    return state.currentDb;
});
const switchHint = computed(() => {
    switch (state.currentDbType) {
        case 'mysql': return '执行 USE 库名 可切换当前库，后续查询在该库执行';
        case 'postgres': return '执行 SET search_path TO schema 可切换当前 schema';
        case 'redis': return '执行 SELECT 0-15 可切换当前 DB 索引';
        default: return '';
    }
});

// 切换实例时，当前库重置为该实例配置的库，并清空上一次结果
const onInstanceChange = (val: number | undefined) => {
    const found = options.value.find((o) => o.id === val);
    state.currentDb = found ? (found.database || '') : '';
    state.currentDbType = found ? (found.type || '') : '';
    state.result = null;
};

// 下拉展开时刷新实例列表，保证新增/停用的实例即时可见
const onInstanceDropdown = (visible: boolean) => {
    if (visible) loadOptions();
};

const loadOptions = async () => {
    try {
        const res = await databaseApi.getInstanceOptions();
        if (res && res.code == 200) {
            options.value = res.data || [];
            // 已选实例但当前库为空时，按实例配置初始化
            if (state.instanceId && !state.currentDb) {
                onInstanceChange(state.instanceId);
            }
        }
    } catch (error) {
        // 下拉加载失败时保持为空
    }
};

const onExecute = async () => {
    if (!state.instanceId) {
        ElMessage.warning('请选择数据库实例');
        return;
    }
    if (!state.sql.trim()) {
        ElMessage.warning('请输入 SQL 或命令');
        return;
    }
    state.executing = true;
    try {
        const res = await databaseApi.executeQuery({
            instanceId: state.instanceId,
            sql: state.sql,
            allowWrite: state.allowWrite,
            database: state.currentDb,
        });
        if (res && res.code == 200) {
            const data = res.data;
            // 切换库语句：只更新当前库与提示，不占结果表格
            if (data?.message?.startsWith('已切换到库')) {
                state.currentDb = data.database || state.currentDb;
                state.result = null;
                ElMessage.success(data.message);
                return;
            }
            // 普通查询：同步后端回显的实际库，防止状态漂移
            if (data?.database && data.database !== state.currentDb) {
                state.currentDb = data.database;
            }
            state.result = data;
            state.activeTab = 'result';
            ElMessage.success('执行完成');
        }
    } finally {
        state.executing = false;
    }
};

const buildLogQuery = () => {
    const query: Record<string, any> = {};
    Object.keys(state.logParam).forEach((key) => {
        const val = (state.logParam as any)[key];
        if (val !== undefined && val !== null && val !== '') query[key] = val;
    });
    return query;
};

const getLogs = async () => {
    state.logLoading = true;
    try {
        const res = await databaseApi.getQueryLogPage(buildLogQuery());
        if (res && res.code == 200) {
            state.logs = res.data || [];
            state.logTotal = res.total || 0;
        }
    } finally {
        state.logLoading = false;
    }
};

const onLogCurrentChange = (val: number) => {
    state.logParam.pageNum = val;
    getLogs();
};
const onLogSizeChange = (val: number) => {
    state.logParam.pageSize = val;
    getLogs();
};

onMounted(() => {
    loadOptions();
    getLogs();
});
</script>

<style scoped lang="scss">
.layout-padding-view { overflow-y: auto; }
:deep(.el-card) { height: 100%; display: flex; flex-direction: column; }
:deep(.el-card__body) { flex: 1; overflow-y: auto; display: flex; flex-direction: column; }
.editor-wrapper { height: 240px; border: 1px solid var(--el-border-color); border-radius: 4px; overflow: hidden; }
.editor-wrapper.dark { background: #282c34; }
.editor-toolbar { display: flex; justify-content: flex-end; padding: 4px 8px; border-bottom: 1px solid var(--el-border-color); }
.result-meta { display: flex; align-items: center; margin-bottom: 10px; }
.form-tip { font-size: 12px; color: var(--el-text-color-secondary); }
</style>
