<template>
	<div class="diff-view">
		<div v-if="!hasDiff" class="diff-empty">无差异</div>
		<template v-else>
			<div class="diff-stats">
				<span class="diff-stat-add">+{{ diff?.content?.added ?? 0 }}</span>
				<span class="diff-stat-del">-{{ diff?.content?.removed ?? 0 }}</span>
				<span v-if="diff?.content?.changed" class="diff-stat-changed">修改块 {{ diff.content.changed }}</span>
				<span v-if="diff?.from && diff?.to" class="diff-meta-text">
					v{{ diff.from.versionNo }} → v{{ diff.to.versionNo }}
				</span>
			</div>

			<div v-if="lines.length > 0" class="diff-content">
				<div v-for="(line, index) in lines" :key="index" class="diff-line" :class="line.cls">{{ line.text }}</div>
			</div>

			<div class="diff-section-title">变量差异</div>
			<div v-if="variables.length === 0" class="diff-empty-inline">变量定义无变化</div>
			<el-table v-else :data="variables" size="small" border style="width: 100%">
				<el-table-column prop="name" label="变量名" width="160" show-overflow-tooltip />
				<el-table-column label="变更" width="90">
					<template #default="scope">
						<el-tag :type="changeTag(scope.row.change)" size="small">{{ changeLabel(scope.row.change) }}</el-tag>
					</template>
				</el-table-column>
				<el-table-column label="旧值" min-width="220">
					<template #default="scope">
						<pre class="var-side">{{ formatSide(scope.row.from) }}</pre>
					</template>
				</el-table-column>
				<el-table-column label="新值" min-width="220">
					<template #default="scope">
						<pre class="var-side">{{ formatSide(scope.row.to) }}</pre>
					</template>
				</el-table-column>
			</el-table>
		</template>
	</div>
</template>

<script setup lang="ts" name="configDiffView">
import { computed } from 'vue';

const props = withDefaults(defineProps<{ diff: any; variableMode?: 'template' | 'playbook' }>(), {
	variableMode: 'template',
});

const lines = computed(() => {
	const unified = String(props.diff?.content?.unified || '');
	if (!unified) return [];
	return unified.split('\n').map((line) => {
		let cls = 'diff-ctx';
		if (line.startsWith('+++') || line.startsWith('---')) cls = 'diff-meta';
		else if (line.startsWith('@@')) cls = 'diff-hunk';
		else if (line.startsWith('+')) cls = 'diff-add';
		else if (line.startsWith('-')) cls = 'diff-del';
		return { text: line || ' ', cls };
	});
});

const variables = computed(() => (Array.isArray(props.diff?.variables) ? props.diff.variables : []));

const hasDiff = computed(() => {
	if (lines.value.length > 0) return true;
	if (variables.value.length > 0) return true;
	return false;
});

const changeLabel = (change?: string) => {
	if (change === 'added') return '新增';
	if (change === 'removed') return '删除';
	if (change === 'changed') return '修改';
	return change || '—';
};

const changeTag = (change?: string) => {
	if (change === 'added') return 'success';
	if (change === 'removed') return 'danger';
	if (change === 'changed') return 'warning';
	return 'info';
};

const formatSide = (side: any): string => {
	if (side === null || side === undefined) return '—';
	if (typeof side !== 'object') return String(side);
	if (props.variableMode === 'playbook') {
		try {
			return JSON.stringify(side, null, 2);
		} catch (error) {
			return String(side);
		}
	}
	if ('type' in side || 'required' in side || 'defaultValue' in side) {
		const required = side.required === true || side.required === '1' || side.required === 1;
		const sensitive = side.sensitive === true || side.sensitive === '1' || side.sensitive === 1;
		const defaultValue = side.defaultValue === undefined || side.defaultValue === null || side.defaultValue === '' ? '（空）' : side.defaultValue;
		return [
			`类型：${side.type ?? '—'}`,
			`必填：${required ? '是' : '否'}`,
			`敏感：${sensitive ? '是' : '否'}`,
			`默认值：${defaultValue}`,
			`说明：${side.description || '—'}`,
		].join('\n');
	}
	try {
		return JSON.stringify(side, null, 2);
	} catch (error) {
		return String(side);
	}
};
</script>

<style scoped lang="scss">
.diff-view {
	font-size: 13px;
	color: var(--el-text-color-regular);
}

.diff-empty {
	padding: 24px 0;
	text-align: center;
	font-size: 13px;
	color: var(--el-text-color-secondary);
}

.diff-empty-inline {
	padding: 8px 0;
	font-size: 12px;
	color: var(--el-text-color-secondary);
}

.diff-stats {
	display: flex;
	align-items: center;
	flex-wrap: wrap;
	gap: 12px;
	margin-bottom: 10px;
	font-family: var(--og-font-mono, Consolas, monospace);
	font-size: 12px;
}

.diff-stat-add {
	color: var(--og-positive, #16a34a);
}

.diff-stat-del {
	color: var(--og-negative, #dc2626);
}

.diff-stat-changed {
	color: var(--el-text-color-secondary);
}

.diff-meta-text {
	margin-left: auto;
	color: var(--el-text-color-secondary);
}

.diff-content {
	border: 1px solid var(--og-hairline, var(--el-border-color-lighter));
	border-radius: 8px;
	background: var(--el-fill-color-lighter);
	overflow-x: auto;
	max-height: 360px;
	overflow-y: auto;
	margin-bottom: 16px;
}

.diff-line {
	padding: 1px 12px;
	font-family: var(--og-font-mono, Consolas, monospace);
	font-size: 12px;
	line-height: 1.7;
	white-space: pre;
	color: var(--el-text-color-regular);
}

.diff-meta {
	color: var(--el-text-color-secondary);
	font-weight: 600;
}

.diff-hunk {
	background: var(--el-fill-color);
	color: var(--el-text-color-secondary);
}

.diff-add {
	background: rgba(22, 163, 74, 0.1);
}

.diff-del {
	background: rgba(220, 38, 38, 0.1);
}

.diff-section-title {
	font-size: 13px;
	font-weight: 600;
	margin-bottom: 8px;
	color: var(--el-text-color-primary);
}

.var-side {
	margin: 0;
	font-family: var(--og-font-mono, Consolas, monospace);
	font-size: 12px;
	line-height: 1.6;
	white-space: pre-wrap;
	word-break: break-word;
}
</style>
