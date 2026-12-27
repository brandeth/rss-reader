import { expect, test } from 'vite-plus/test';
import { findCommands } from '@/lib/commands';
import type { Command } from '@/lib/commands';

function command(label: string, kind = 'Feed'): Command {
    return { id: label, label, kind, icon: null, run: () => {} };
}

function find(commands: Command[], search: string): string[] {
    return findCommands(commands, search).map(({ label }) => label);
}

test('without a search, commands keep their order', () => {
    expect(find([command('B'), command('A')], ' ')).toEqual(['B', 'A']);
});

test('the closest matches come first', () => {
    const commands = ['Webdesign', 'Smashing Design', 'Design'].map((label) =>
        command(label),
    );

    expect(find(commands, 'design')).toEqual([
        'Design',
        'Smashing Design',
        'Webdesign',
    ]);
});

test('every word must match, in any order and also in the kind of command', () => {
    const commands = [command('Cards layout', 'Layout'), command('Cards')];

    expect(find(commands, 'layout  cards')).toEqual(['Cards layout']);
    expect(find(commands, 'feed cards')).toEqual(['Cards']);
    expect(find(commands, 'nothing')).toEqual([]);
});

test('capitals and accents do not matter', () => {
    expect(find([command('Café Culture')], 'CAFE')).toEqual(['Café Culture']);
});

test('long lists are cut off after the closest matches', () => {
    const commands = Array.from({ length: 60 }, (_, index) =>
        command(`A feed ${index}`),
    );

    const labels = find([...commands, command('Feed me')], 'feed');

    expect(labels).toHaveLength(50);
    expect(labels[0]).toBe('Feed me');
});
