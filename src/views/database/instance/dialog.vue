<template>
    <div class="database-instance-dialog-container">
        <el-dialog :title="state.dialog.title" v-model="state.dialog.visible" width="680px">
            <el-form ref="dialogFormRef" :rules="rules" :model="state.form" label-width="100px">
                <el-row :gutter="35">
                    <el-col :xs="24" :sm="12" :md="12" :lg="12" :xl="12" class="mb20">
                        <el-form-item label="实例名称" prop="name">
                            <el-input v-model="state.form.name" placeholder="请输入实例名称" maxlength="128" class="w100"></el-input>
                        </el-form-item>
                    </el-col>
                    <el-col :xs="24" :sm="12" :md="12" :lg="12" :xl="12" class="mb20">
                        <el-form-item label="数据库类型" prop="type">
                            <el-select v-model="state.form.type" class="w100" @change="onTypeChange">
                                <el-option label="MySQL" value="mysql" />
                                <el-option label="PostgreSQL" value="postgres" />
                                <el-option label="Redis" value="redis" />
                            </el-select>
                        </el-form-item>
                    </el-col>
                    <el-col :xs="24" :sm="12" :md="12" :lg="12" :xl="12" class="mb20">
                        <el-form-item label="主机地址" prop="host">
                            <el-input v-model="state.form.host" placeholder="IP 或域名" class="w100"></el-input>
                        </el-form-item>
                    </el-col>
                    <el-col :xs="24" :sm="12" :md="12" :lg="12" :xl="12" class="mb20">
                        <el-form-item label="端口" prop="port">
                            <el-input-number v-model="state.form.port" :min="0" :max="65535" controls-position="right" class="w100" />
                        </el-form-item>
                    </el-col>
                    <el-col :xs="24" :sm="12" :md="12" :lg="12" :xl="12" class="mb20">
                        <el-form-item label="数据库名" prop="database">
                            <el-input v-model="state.form.database" placeholder="Redis 可留空" class="w100"></el-input>
                        </el-form-item>
                    </el-col>
                    <el-col :xs="24" :sm="12" :md="12" :lg="12" :xl="12" class="mb20">
                        <el-form-item label="用户名" prop="username">
                            <el-input v-model="state.form.username" placeholder="Redis 可留空" class="w100"></el-input>
                        </el-form-item>
                    </el-col>
                    <el-col :xs="24" :sm="24" :md="24" :lg="24" :xl="24" class="mb20">
                        <el-form-item label="密码" prop="password">
                            <el-input v-model="state.form.password" type="password" show-password placeholder="留空表示不修改（编辑时）" class="w100"></el-input>
                            <div class="form-tip">密码提交后由服务端加密存储，任何接口都不会返回密码明文或密文。</div>
                        </el-form-item>
                    </el-col>
                    <el-col :xs="24" :sm="24" :md="24" :lg="24" :xl="24" class="mb20" v-if="state.form.type === 'postgres'">
                        <el-form-item label="扩展参数" prop="options">
                            <el-input v-model="state.form.options" placeholder='如 {"sslmode":"require"} 或 sslmode=require' class="w100"></el-input>
                            <div class="form-tip">PostgreSQL 连接参数，默认 sslmode=disable。</div>
                        </el-form-item>
                    </el-col>
                    <el-col :xs="24" :sm="8" :md="8" :lg="8" :xl="8" class="mb20">
                        <el-form-item label="启用状态" prop="enabled">
                            <el-switch v-model="state.form.enabled" inline-prompt active-text="启" active-value="1" inactive-text="禁" inactive-value="0"></el-switch>
                        </el-form-item>
                    </el-col>
                    <el-col :xs="24" :sm="24" :md="24" :lg="24" :xl="24" class="mb20">
                        <el-form-item label="备注" prop="remark">
                            <el-input v-model="state.form.remark" type="textarea" :rows="2" maxlength="500"></el-input>
                        </el-form-item>
                    </el-col>
                </el-row>
            </el-form>
            <template #footer>
                <span class="dialog-footer">
                    <el-button @click="onCancel">取 消</el-button>
                    <el-button type="primary" @click="onSubmit">确 定</el-button>
                </span>
            </template>
        </el-dialog>
    </div>
</template>

<script setup lang="ts" name="databaseInstanceDialog">
import { reactive, ref } from 'vue';
import { ElMessage } from 'element-plus';
import { useDatabaseApi } from '/@/api/database';
import { RowDbInstanceType } from '/@/types/views';

const databaseApi = useDatabaseApi();
const emit = defineEmits(['refresh']);
const dialogFormRef = ref();

const defaultPorts: Record<string, number> = { mysql: 3306, postgres: 5432, redis: 6379 };

const rules = reactive({
    name: [{ required: true, message: '请输入实例名称', trigger: 'blur' }],
    type: [{ required: true, message: '请选择数据库类型', trigger: 'change' }],
    host: [{ required: true, message: '请输入主机地址', trigger: 'blur' }],
});

const initForm = {
    id: 0,
    name: '',
    type: 'mysql',
    host: '',
    port: 3306,
    database: '',
    username: '',
    password: '',
    options: '',
    enabled: '1',
    remark: '',
};

const state = reactive({
    form: { ...initForm },
    dialog: { visible: false, title: '', type: '' },
});

// 记录上一次的数据库类型，用于判断端口是否仍是「自动带入的默认值」
let previousType = initForm.type;

const onTypeChange = (type: string) => {
    // 仅当端口为空、或仍是旧类型的默认端口时，才随类型切换；用户手动改过的端口保持不变
    if (!state.form.port || state.form.port === defaultPorts[previousType]) {
        state.form.port = defaultPorts[type] || 0;
    }
    previousType = type;
};

const openDialog = (type: string, row?: RowDbInstanceType) => {
    if (type === 'edit' && row) {
        state.form = { ...row, password: '' } as any;
        state.dialog.title = '编辑数据库实例';
    } else {
        state.form = { ...initForm, port: 3306 };
        state.dialog.title = '添加数据库实例';
    }
    state.dialog.visible = true;
    state.dialog.type = type;
    previousType = state.form.type;
};

const onCancel = () => {
    state.dialog.visible = false;
};

const onSubmit = async () => {
    try {
        await dialogFormRef.value?.validate();
        const submitData: Record<string, any> = { ...state.form };
        if (state.dialog.type === 'add') {
            delete submitData.id;
            await databaseApi.addInstance(submitData);
            ElMessage.success('添加成功');
        } else {
            await databaseApi.updateInstance(submitData);
            ElMessage.success('修改成功');
        }
        state.dialog.visible = false;
        emit('refresh');
    } catch (error) {
        // 表单校验未通过
    }
};

defineExpose({ openDialog });
</script>

<style scoped lang="scss">
.form-tip {
    font-size: 12px;
    color: var(--el-text-color-secondary);
    line-height: 18px;
}
</style>
