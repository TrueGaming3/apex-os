#!/usr/bin/env python3
"""Builds APEX's iPhone shortcuts so nobody has to build them by hand.

  python3 scripts/make-shortcuts.py          writes unsigned files to /tmp/apex-shortcuts
  python3 scripts/make-shortcuts.py --sign   also signs them into public/shortcuts

iPhone only installs signed shortcuts. Signing uses the free service
sign.shortcuty.app (no Mac or account). The files hold no personal data.
The file name is the name the shortcut gets on the phone, so keep it.
"""
import os, plistlib, subprocess, sys, uuid

OUT, PUB = '/tmp/apex-shortcuts', os.path.join(os.path.dirname(__file__), '..', 'public', 'shortcuts')
NS = uuid.UUID('6f0d3a52-0000-4000-8000-000000000000')


class Flow:
    def __init__(self, name):
        self.name, self.actions, self.n = name, [], 0

    def add(self, action, out=None, **params):
        self.n += 1
        uid = str(uuid.uuid5(NS, f'{self.name}{self.n}')).upper()
        self.actions.append({'WFWorkflowActionIdentifier': 'is.workflow.actions.' + action, 'WFWorkflowActionParameters': {'UUID': uid, **params}})
        return {'OutputUUID': uid, 'Type': 'ActionOutput', 'OutputName': out or action}

    def text(self, *parts):
        s, at = '', {}
        for p in parts:
            if isinstance(p, dict):
                at['{%d, 1}' % len(s)] = p
                s += '\ufffc'
            else:
                s += p
        value = {'Value': {'string': s, 'attachmentsByRange': at}, 'WFSerializationType': 'WFTextTokenString'}
        return self.add('gettext', 'Text', WFTextActionText=value)

    def copy(self, ref):
        self.add('setclipboard', WFInput=var(ref))

    def notify(self, body):
        self.add('notification', WFNotificationActionTitle='APEX', WFNotificationActionBody=body)

    def dump(self, color, glyph):
        return plistlib.dumps({
            'WFWorkflowActions': self.actions,
            'WFWorkflowClientVersion': '2605.0.5',
            'WFWorkflowMinimumClientVersion': 900,
            'WFWorkflowMinimumClientVersionString': '900',
            'WFWorkflowHasOutputFallback': False,
            'WFWorkflowHasShortcutInputVariables': False,
            'WFWorkflowIcon': {'WFWorkflowIconStartColor': color, 'WFWorkflowIconGlyphNumber': glyph},
            'WFWorkflowImportQuestions': [],
            'WFWorkflowInputContentItemClasses': [],
            'WFWorkflowOutputContentItemClasses': [],
            'WFWorkflowTypes': [],
        }, fmt=plistlib.FMT_BINARY)


var = lambda ref: {'Value': ref, 'WFSerializationType': 'WFTextTokenAttachment'}


def find(f, kind, days=None, by_day=False, latest=False):
    """Find Health Samples. days=None means today."""
    date = {'Operator': 1002, 'Values': {'Number': 7, 'Unit': 16}} if days is None else {'Operator': 1001, 'Values': {'Number': days, 'Unit': 16}}
    rows = [{'Property': 'Type', 'Operator': 4, 'Removable': False, 'Bounded': True,
             'Values': {'Enumeration': {'Value': kind, 'WFSerializationType': 'WFStringSubstitutableState'}}}]
    if days != 0:
        rows.append({'Property': 'Start Date', 'Removable': False, 'Bounded': True, **date})
    p = {'WFContentItemFilter': {'WFSerializationType': 'WFContentPredicateTableTemplate', 'Value': {
        'WFActionParameterFilterPrefix': 1, 'WFContentPredicateBoundedDate': False, 'WFActionParameterFilterTemplates': rows}}}
    if by_day:
        p['WFHKSampleFilteringGroupBy'] = 'Day'
    if latest:
        p.update(WFContentItemSortProperty='Start Date', WFContentItemSortOrder='Latest First', WFContentItemLimitEnabled=True, WFContentItemLimitNumber=1)
    return f.add('filter.health.quantity', 'Health Samples', **p)


detail = lambda f, ref, name: f.add('properties.health.quantity', name, WFInput=var(ref), WFContentItemPropertyName=name)
total = lambda f, ref: f.add('statistics', 'Statistics', Input=var(ref), WFStatisticsOperation='Sum')


def health():
    # iPhone can stop the whole shortcut when Health has nothing for one type,
    # so what's been read is copied after every step, most reliable types first.
    f = Flow('APEX Health Sync')
    t = f.text('steps=', total(f, find(f, 'Steps', by_day=True)))
    f.copy(t)
    t = f.text(t, '\nactive_cal=', total(f, find(f, 'Active Calories', by_day=True)))
    f.copy(t)
    # Whole days, so APEX gets yesterday's final step count.
    days = find(f, 'Steps', days=3, by_day=True)
    t = f.text(t, '\n[daysteps]\n', detail(f, days, 'Value'), '\n[daydates]\n', detail(f, days, 'Start Date'), '\n[end]')
    f.copy(t)
    f.notify('Your numbers are copied. Go back to APEX and tap Paste.')
    t = f.text(t, '\nweight=', detail(f, find(f, 'Weight', days=0, latest=True), 'Value'))
    f.copy(t)
    # Every sleep stage with its length; APEX leaves out Awake and In Bed.
    s = find(f, 'Sleep', days=1)
    t = f.text(t, '\n[sleepstages]\n', detail(f, s, 'Value'), '\n[sleeplengths]\n', detail(f, s, 'Duration'), '\n[end]')
    f.copy(t)
    return f.dump(4282601983, 59782)


def tell():
    f = Flow('Tell APEX')
    said = f.add('dictatetext', 'Dictated Text')
    f.copy(f.text('APEX-TELL: ', said))
    f.notify('Got it. Open APEX and tap Paste to file it.')
    return f.dump(3679049983, 59782)


if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    for name, data in (('APEX Health Sync', health()), ('Tell APEX', tell())):
        src = f'{OUT}/{name}.shortcut'
        open(src, 'wb').write(data)
        print(name, len(data), 'bytes')
        if '--sign' in sys.argv:
            os.makedirs(PUB, exist_ok=True)
            dst = f'{PUB}/{name}.shortcut'
            subprocess.run(['curl', '-sS', '--fail-with-body', '-m', '90', '-F', f'file=@{src};filename=shortcut.shortcut', 'https://sign.shortcuty.app/api/v1/sign', '-o', dst + '.new', '-D', f'{OUT}/headers.txt'], check=True)
            head = open(dst + '.new', 'rb').read(4)
            if head != b'AEA1':
                sys.exit(f'{name}: the signer did not return a signed shortcut')
            os.replace(dst + '.new', dst)
            print('  signed', os.path.getsize(dst), 'bytes')
