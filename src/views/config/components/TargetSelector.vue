<template>
	<div class="target-selector">
		<el-select
			:model-value="modelValue"
			multiple
			filterable
			:loading="loading"
			:disabled="disabled"
			:placeholder="targetType === 'group' ? '请选择主机分组' : '请选择主机'"
			class="w100"
			@update:model-value="onChange"
		>
			<el-option v-for="item in options" :key="item.value" :label="item.label" :value="item.value" />
		</el-select>
		<div class="selector-tip">
			<template v-if="!canLoad">当前账号缺少目标主机下拉权限（config:target:options），无法加载目标列表</template>
			<template v-else-if="targetType === 'group'">
				已选 {{ modelValue.length }} 个分组，按当前授权范围包含约 {{ groupHostCount }} 台主机；实际目标以预览/执行时点为准
			</template>
			<template v-else>已选 {{ modelValue.length }} 台主机</template>
		</div>
	</div>
</template>

<script setup lang="ts" name="configTargetSelector">
import { computed, onMounted, ref } from 'vue';
import { useConfigApi } from '/@/api/config';
import type { ConfigTargetGroupType, ConfigTargetHostType } from '/@/types/views';
import { hasConfigPerm } from '/@/views/config/components/dict';

const props = withDefaults(
	defineProps<{
		modelValue: number[];
		targetType: string;
		disabled?: boolean;
	}>(),
	{ disabled: false }
);

const emit = defineEmits(['update:modelValue']);

const configApi = useConfigApi();
const loading = ref(false);
const hosts = ref<ConfigTargetHostType[]>([]);
const groups = ref<ConfigTargetGroupType[]>([]);
const canLoad = computed(() => hasConfigPerm('config:target:options'));

const options = computed(() => {
	if (props.targetType === 'group') {
		return groups.value.map((group) => ({ value: group.id, label: group.name }));
	}
	return hosts.value.map((host) => ({ value: host.id, label: `${host.name}（${host.ip}）` }));
});

const groupHostCount = computed(() => {
	const selected = new Set(props.modelValue || []);
	if (selected.size === 0) return 0;
	return hosts.value.filter((host) => (host.groupIds || []).some((id) => selected.has(id))).length;
});

const onChange = (value: number[]) => {
	emit('update:modelValue', value || []);
};

const loadOptions = async () => {
	if (!canLoad.value) return;
	loading.value = true;
	try {
		const res = await configApi.getTargetOptions({});
		if (res && res.code === 200) {
			hosts.value = res.data?.hosts || [];
			groups.value = res.data?.groups || [];
		}
	} catch (error) {
		// 拦截器已提示
	} finally {
		loading.value = false;
	}
};

onMounted(() => {
	loadOptions();
});

defineExpose({ loadOptions });
</script>

<style scoped lang="scss">
.selector-tip {
	margin-top: 4px;
	font-size: 12px;
	line-height: 1.6;
	color: var(--el-text-color-secondary);
}
</style>
