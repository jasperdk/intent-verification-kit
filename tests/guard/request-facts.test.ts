// risk-policy-origin: GitHub's GraphQL answer about a request, as the guard reads it. The answers
// are fixtures in the shape GitHub gives; nothing reaches a hosting service.
import { expect, test } from 'vitest';
import { requestFactsOf } from '../../src/guard/github.js';
import { judgeRequest } from '../../src/guard/request.js';

const REPO = 'acme/tool';
const OWNER = 'owner-one';
const page = <T>(nodes: T[], more = false) => ({ nodes, pageInfo: { hasNextPage: more } });

/** An answer for issue 12, filed by an agent and labelled by the owner, with `over` merged into the issue. */
function answer(over: Record<string, unknown> = {}, label: unknown = { createdAt: '2026-12-01T09:00:00Z', updatedAt: '2026-12-01T09:00:00Z' }) {
  return {
    data: {
      repository: {
        nameWithOwner: REPO,
        label,
        issueOrPullRequest: {
          __typename: 'Issue',
          title: 'c1: do the thing',
          createdAt: '2026-12-20T10:00:00Z',
          lastEditedAt: null,
          editor: null,
          state: 'OPEN',
          stateReason: null,
          repository: { nameWithOwner: REPO },
          labels: page([{ name: 'ivk-request' }]),
          timelineItems: page([{ __typename: 'LabeledEvent', createdAt: '2026-12-20T10:00:10Z', actor: { login: OWNER }, label: { name: 'ivk-request' } }]),
          userContentEdits: page([] as unknown[]),
          ...over,
        },
      },
    },
  };
}

const judged = (a: unknown) => judgeRequest('c1', [OWNER], requestFactsOf(a, REPO));

test('risk-policy-origin: a marked issue as GitHub answers it counts', () => {
  expect(judged(answer())).toEqual({ counts: true, notices: [] });
  // The revision that holds the text as opened is no edit.
  const opened = answer({ userContentEdits: page([{ editedAt: '2026-12-20T10:00:00Z', editor: { login: 'agent-bot' } }]) });
  expect(judged(opened).counts).toBe(true);
});

test("risk-policy-origin: GitHub's answer that does not count, or cannot be read, fails", () => {
  const cases: Array<[unknown, string]> = [
    [answer({ __typename: 'PullRequest' }), 'no issue of the base repository'],
    [{ data: { repository: { nameWithOwner: REPO, label: null, issueOrPullRequest: null } } }, 'no issue of the base repository'],
    [answer({ repository: { nameWithOwner: 'elsewhere/moved' } }), 'no issue of the base repository'],
    [{ errors: [{ message: 'Resource not accessible by integration' }] }, 'could not find out'],
    [{ data: { repository: null } }, 'could not find out'],
    [answer({ labels: page([{ name: 'ivk-request' }], true) }), 'could not find out'],
    [answer({ timelineItems: { nodes: [] } }), 'could not find out'],
    [answer({ state: 'CLOSED', stateReason: 'NOT_PLANNED' }), 'closed as not planned'],
    [answer({ userContentEdits: page([{ editedAt: '2026-12-20T11:00:00Z', editor: null }]) }), 'changed its text'],
    [answer({ timelineItems: page([{ __typename: 'RenamedTitleEvent', createdAt: '2026-12-20T11:00:00Z', actor: { login: 'agent-bot' } }]) }), "the owner's labelling does not stand"],
    [answer({}, null), "the owner's labelling does not stand"],
    [answer({}, { createdAt: '2026-12-01T09:00:00Z', updatedAt: '2026-12-20T11:00:00Z' }), "the owner's labelling does not stand"],
    // An edit GitHub reports as the issue's last, with no revision in the list: still an edit.
    [answer({ lastEditedAt: '2026-12-20T11:00:00Z', editor: { login: 'agent-bot' } }), 'agent-bot changed its text'],
  ];
  for (const [a, words] of cases) {
    const j = judged(a);
    expect(j.counts, JSON.stringify(a)).toBe(false);
    if (!j.counts) expect(j.why, JSON.stringify(a)).toContain(words);
  }
});

test("risk-policy-origin: an owner's edit in GitHub's answer is a notice", () => {
  const j = judged(answer({ lastEditedAt: '2026-12-20T11:00:00Z', editor: { login: 'Owner-One' }, userContentEdits: page([{ editedAt: '2026-12-20T11:00:00Z', editor: { login: 'Owner-One' } }]) }));
  expect(j).toEqual({ counts: true, notices: ['Owner-One, a named owner, changed its text after the label was added'] });
});
