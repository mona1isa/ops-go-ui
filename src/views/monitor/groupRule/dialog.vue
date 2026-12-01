<template>
    <div class="monitor-group-rule-dialog-container">
        <el-dialog :title="state.dialog.title" v-model="state.dialog.visible" width="760px">
            <el-form ref="ruleDialogFormRef" :rules="rules" :model="state.ruleForm" label-width="110px">
                <el-row :gutter="35">
                    <el-col :xs="24" :sm="12" :md="12" :lg="12" :xl="12" class="mb20">
                        <el-form-item label="规则名称" prop="name">
                            <el-input v-model="state.ruleForm.name" placeholder="请输入组合规则名称" maxlength="128" class="w100"></el-input>
                        </el-form-item>
                    </el-col>
                    <el-col :xs="24" :sm="12" :md="12" :lg="12" :xl="12" class="mb20">
                        <el-form-item label="聚合逻辑" prop="logic">
                            <el-select v-model="state.ruleForm.logic" class="w100">
                                <el-option v-for="item in logicOptions" :key="item.value" :label="item.label" :value="item.value" />
                            </el-select>
                        </el-form-item>
                    </el-col>
                    <el-col :xs="24" :sm="24" :md="24" :lg="24" :xl="24" class="mb20">
                        <el-form-item label="子规则" prop="ruleIds">
                            <el-select v-model="state.ruleForm.ruleIds" multiple filterable placeholder="请选择 2-10 条告警规则" class="w100">
                                <el-option v-for="item in ruleList" :key="item.id" :label="item.name" :value="item.id" />
                            </el-select>
                            <div class="form-tip">AND：所有选中规则在同一主机命中才触发；OR：任一规则命中即触发。</div>
                        </el-form-item>
                    </el-col>
                    <el-col :xs="24" :sm="8" :md="8" :lg="8" :xl="8" class="mb20">
                        <el-form-item label="告警级别" prop="severity">
                            <el-select v-model="state.ruleForm.severity" class="w100">
                                <el-option label="紧急" :value="1" />
                                <el-option label="警告" :value="2" />
                                <el-option label="提醒" :value="3" />
                            </el-select>
                        </el-form-item>
                    </el-col>
                    <el-col :xs="24" :sm="8" :md="8" :lg="8" :xl="8" class="mb20">
                        <el-form-item label="持续时长" prop="forSec">
                            <el-input-number v-model="state.ruleForm.forSec" :min="0" :max="86400" controls-position="right" class="w100" />
                            <div class="form-tip">秒，0 表示即时触发</div>
                        </el-form-item>
                    </el-col>
                    <el-col :xs="24" :sm="8" :md="8" :lg="8" :xl="8" class="mb20">
                        <el-form-item label="告警冷却" prop="cooldownSec">
                            <el-input-number v-model="state.ruleForm.cooldownSec" :min="0" :max="86400" controls-position="right" class="w100" />
                            <div class="form-tip">秒，重复通知间隔</div>
                        </el-form-item>
                    </el-col>
                    <el-col :xs="24" :sm="8" :md="8" :lg="8" :xl="8" class="mb20">
                        <el-form-item label="静音" prop="muted">
                            <el-switch v-model="state.ruleForm.muted" inline-prompt active-text="静" inactive-text="常"></el-switch>
                        </el-form-item>
                    </el-col>
                    <el-col :xs="24" :sm="8" :md="8" :lg="8" :xl="8" class="mb20">
                        <el-form-item label="启用状态" prop="enabled">
                            <el-switch v-model="state.ruleForm.enabled" inline-prompt active-text="启" active-value="1" inactive-text="禁" inactive-value="0"></el-switch>
                        </el-form-item>
                    </el-col>
                    <el-col :xs="24" :sm="24" :md="24" :lg="24" :xl="24" class="mb20">
                        <el-form-item label="通知渠道" prop="channelIds">
                            <el-select v-model="state.ruleForm.channelIds" multiple placeholder="请选择通知渠道" class="w100">
                                <el-option
                                    v-for="item in channelList"
                                    :key="item.id"
                                    :label="`${item.name}（${channelTypeName(item.type)}）`"
                                    :value="item.id"
                                />
                            </el-select>
                            <div v-if="channelList.length === 0" class="form-tip">暂无启用的通知渠道，请先到"通知渠道"页面添加</div>
                        </el-form-item>
                    </el-col>
                    <el-col :xs="24" :sm="24" :md="24" :lg="24" :xl="24" class="mb20">
                        <el-form-item label="备注" prop="remark">
                            <el-input v-model="state.ruleForm.remark" type="textarea" maxlength="500"></el-input>
                        </el-form-item>
                    </el-col>
                </el-row>
            </el-form>

            <template #footer>
                <span class="dialog-footer">
                    <el-button @click="onCancel">取 消</el-button>
                    <el-button type="warning" plain :loading="testLoading" @click="onTest">试 算</el-button>
                    <el-button type="primary" @click="onSubmit">确 定</el-button>
                </span>
            </template>

            <!-- 试算结果 -->
            <el-dialog v-model="testDialogVisible" title="组合规则试算" width="520px" append-to-body>
                <el-descriptions :column="1" border size="small">
                    <el-descriptions-item label="逻辑">{{ testResult?.logic || '—' }}</el-descriptions-item>
                    <el-descriptions-item label="子规则">{{ testResult?.childNames?.join('、') || '—' }}</el-descriptions-item>
                    <el-descriptions-item label="命中情况">
                        <el-tag :type="(testResult?.hit || 0) > 0 ? 'danger' : 'success'" size="small">
                            命中 {{ testResult?.hit || 0 }} / {{ testResult?.matched || 0 }} 条序列
                        </el-tag>
                    </el-descriptions-item>
                    <el-descriptions-item label="命中主机">{{ testResult?.hitInstances?.join('、') || '无' }}</el-descriptions-item>
                    <el-descriptions-item label="说明">{{ testResult?.message || '—' }}</el-descriptions-item>
                </el-descriptions>
                <div class="form-tip mt10">试算仅查询当前数据，不会生成告警事件、不会发送通知。</div>
                <template #footer>
                    <el-button @click="testDialogVisible = false">关闭</el-button>
                </template>
            </el-dialog>
        </el-dialog>
    </div>
</template>

<script setup lang="ts" name="monitorGroupRuleDialog">
import { reactive, ref } from 'vue';
import { ElMessage } from 'element-plus';
import { useMonitorApi } from '/@/api/monitor';
import { RowMonitorGroupRuleType, MonitorGroupRuleTestResultType } from '/@/types/views';
import { channelTypeName } from '/@/views/monitor/channel/dict';
import { logicOptions } from '/@/views/monitor/groupRule/dict';

const monitorApi = useMonitorApi();

const emit = defineEmits(['refresh']);

const ruleDialogFormRef = ref();
const channelList = ref<any[]>([]);
const ruleList = ref<any[]>([]);
const testLoading = ref(false);
const testDialogVisible = ref(false);
const testResult = ref<MonitorGroupRuleTestResultType | null>(null);

const rules = reactive({
    name: [{ required: true, message: '请输入组合规则名称', trigger: 'blur' }],
    logic: [{ required: true, message: '请选择聚合逻辑', trigger: 'change' }],
    ruleIds: [
        {
            validator: (_rule: any, value: number[], callback: any) => {
                if (!value || value.length < 2) {
                    callback(new Error('请至少选择 2 条子规则'));
                } else if (value.length > 10) {
                    callback(new Error('最多支持 10 条子规则'));
                } else {
                    callback();
                }
            },
            trigger: 'change',
        },
    ],
});

const initState = {
    id: 0,
    name: '',
    logic: 'AND',
    ruleIds: [] as number[],
    severity: 2,
    forSec: 0,
    cooldownSec: 300,
    muted: '0',
    channelIds: [] as number[],
    enabled: '1',
    remark: '',
};

const state = reactive({
    ruleForm: { ...initState },
    dialog: {
        visible: false,
        title: '',
        type: '',
    },
});

const loadOptions = async () => {
    try {
        const [channels, rulesRes] = await Promise.all([
            monitorApi.getChannelOptions(),
            monitorApi.getRulePage({ pageNum: 1, pageSize: 500, enabled: '1' }),
        ]);
        if (channels && channels.code == 200) {
            channelList.value = channels.data || [];
        }
        if (rulesRes && rulesRes.code == 200) {
            ruleList.value = rulesRes.data || [];
        }
    } catch (error) {
        // 下拉数据加载失败时保持为空
    }
};

const openDialog = (type: string, row?: RowMonitorGroupRuleType) => {
    if (type === 'edit' && row) {
        state.ruleForm = {
            ...row,
            ruleIds: (row.ruleIds || '').split(',').filter(Boolean).map((id) => Number(id.trim())),
            channelIds: (row.channelIds || '').split(',').filter(Boolean).map((id) => Number(id.trim())),
        };
        state.dialog.title = '编辑组合告警规则';
    } else {
        state.ruleForm = { ...initState, ruleIds: [], channelIds: [] };
        state.dialog.title = '添加组合告警规则';
    }
    state.dialog.visible = true;
    state.dialog.type = type;
    testResult.value = null;
    loadOptions();
};

const onCancel = () => {
    state.dialog.visible = false;
};

const onTest = async () => {
    try {
        await ruleDialogFormRef.value?.validate();
    } catch (error) {
        return;
    }
    testLoading.value = true;
    try {
        const res = await monitorApi.testGroupRule({
            logic: state.ruleForm.logic,
            ruleIds: state.ruleForm.ruleIds,
        });
        if (res && res.code == 200) {
            testResult.value = res.data;
            testDialogVisible.value = true;
        }
    } finally {
        testLoading.value = false;
    }
};

const onSubmit = async () => {
    try {
        await ruleDialogFormRef.value?.validate();
        const submitData: Record<string, any> = {
            ...state.ruleForm,
            ruleIds: (state.ruleForm.ruleIds || []).join(','),
            channelIds: (state.ruleForm.channelIds || []).join(','),
        };
        if (state.dialog.type === 'add') {
            delete submitData.id;
            await monitorApi.addGroupRule(submitData);
            ElMessage.success('添加成功');
        } else {
            await monitorApi.updateGroupRule(submitData);
            ElMessage.success('修改成功');
        }
        state.dialog.visible = false;
        emit('refresh');
    } catch (error) {
        // 表单校验未通过
    }
};

defineExpose({
    openDialog,
});
</script>

<style scoped lang="scss">
.form-tip {
    font-size: 12px;
    color: var(--el-text-color-secondary);
    line-height: 18px;
}
</style>
