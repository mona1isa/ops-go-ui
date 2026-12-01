export const logicOptions = [
    { label: 'AND（全部满足）', value: 'AND' },
    { label: 'OR（任一满足）', value: 'OR' },
];

export const logicLabel = (logic: string): string => {
    return logic === 'AND' ? 'AND（全部满足）' : logic === 'OR' ? 'OR（任一满足）' : logic || '—';
};

export const logicTag = (logic: string): string => {
    return logic === 'AND' ? 'primary' : 'warning';
};
