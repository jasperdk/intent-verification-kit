import { expect, test } from 'vitest';
import { readJunit } from '../../src/verify/junit.js';

const PYTEST_XUNIT1 = `<?xml version="1.0" encoding="utf-8"?>
<testsuites><testsuite name="pytest" errors="0" failures="1" skipped="1" tests="4">
<testcase classname="tests.test_auth" file="tests/test_auth.py" line="3" name="test_login" time="0.001"/>
<testcase classname="tests.test_auth" file="tests/test_auth.py" line="7" name="test_logout" time="0.001">
  <failure message="assert 1 == 2">def test_logout():
&gt;       assert 1 == 2</failure>
</testcase>
<testcase classname="tests.test_auth" file="tests/test_auth.py" line="9" name="test_later"><skipped type="pytest.skip" message="later"/></testcase>
<testcase classname="tests.test_cart.TestCart" file="tests/test_cart.py" line="2" name="test_add"><system-out><![CDATA[<not xml> & stuff]]></system-out></testcase>
</testsuite></testsuites>`;

test('a pytest report (xunit1): each testcase with its file, class, name and status', () => {
  const r = readJunit(PYTEST_XUNIT1);
  expect(r).not.toBeNull();
  expect(r!.tests).toEqual([
    { file: 'tests/test_auth.py', classname: 'tests.test_auth', name: 'test_login', status: 'passed' },
    { file: 'tests/test_auth.py', classname: 'tests.test_auth', name: 'test_logout', status: 'failed' },
    { file: 'tests/test_auth.py', classname: 'tests.test_auth', name: 'test_later', status: 'skipped' },
    { file: 'tests/test_cart.py', classname: 'tests.test_cart.TestCart', name: 'test_add', status: 'passed' },
  ]);
  expect(r!.files).toEqual([]);
});

test('an error is a failed test; a testcase without a file takes the nearest suite file, else has none', () => {
  const xml = `<testsuite name="outer" file="spec/outer_spec.rb">
    <testsuite name="inner"><testcase name="a"><error message="boom"/></testcase></testsuite>
    <testsuite name="other" file="spec/other_spec.rb"><testcase name="b" classname="Other"/></testsuite>
  </testsuite>`;
  expect(readJunit(xml)!.tests).toEqual([
    { file: 'spec/outer_spec.rb', name: 'a', status: 'failed' },
    { file: 'spec/other_spec.rb', classname: 'Other', name: 'b', status: 'passed' },
  ]);
  const bare = readJunit('<testsuites><testsuite name="s"><testcase classname="pkg.T" name="t1"/></testsuite></testsuites>');
  expect(bare!.tests).toEqual([{ classname: 'pkg.T', name: 't1', status: 'passed' }]);
});

test('the classname is never part of the name; entities and character references are decoded', () => {
  const r = readJunit(`<testsuite name="s"><testcase classname="a &gt; b" name="x &amp; y &lt;z&gt; &quot;q&quot; &apos;s&apos; &#65;&#x42;"/></testsuite>`);
  expect(r!.tests[0]).toEqual({ classname: 'a > b', name: `x & y <z> "q" 's' AB`, status: 'passed' });
});

test('a suite with an error or failure of its own is a file that failed to load', () => {
  const xml = `<testsuites>
    <testsuite name="tests/test_x.py" file="tests/test_x.py"><error message="ImportError: no module named x">trace</error></testsuite>
    <testsuite name="anon"><failure>collection failed
second line</failure></testsuite>
  </testsuites>`;
  const r = readJunit(xml)!;
  expect(r.tests).toEqual([]);
  expect(r.files).toEqual([
    { file: 'tests/test_x.py', suite: 'tests/test_x.py', loadError: 'ImportError: no module named x' },
    { suite: 'anon', loadError: 'collection failed' },
  ]);
});

test('comments, processing instructions, a byte order mark and other elements are passed over', () => {
  const xml = `﻿<?xml version="1.0"?>\n<!-- written by a runner -->\n<testsuites>
    <properties><property name="p" value="v"/></properties>
    <testsuite name="s"><!-- c --><testcase name="t"><system-err>x</system-err></testcase></testsuite>
  </testsuites>\n<!-- end -->\n`;
  expect(readJunit(xml)!.tests).toEqual([{ name: 't', status: 'passed' }]);
});

test.each([
  ['a DOCTYPE', '<?xml version="1.0"?><!DOCTYPE x [<!ENTITY e "x">]><testsuite name="s"/>'],
  ['an unclosed element', '<testsuites><testsuite name="s"><testcase name="t"></testsuite></testsuites>'],
  ['a missing root end', '<testsuites><testsuite name="s"/>'],
  ['an unknown entity', '<testsuite name="s"><testcase name="a &nbsp; b"/></testsuite>'],
  ['another root', '<results><test name="t"/></results>'],
  ['a testcase without a name', '<testsuite name="s"><testcase classname="c"/></testsuite>'],
  ['text after the root', '<testsuite name="s"/>trailing'],
  ['two roots', '<testsuite name="s"/><testsuite name="t"/>'],
  ['an unquoted attribute', '<testsuite name=s/>'],
  ['an empty file', ''],
  ['JSON', '{"testResults": []}'],
])('%s is not a test report', (_, xml) => {
  expect(readJunit(xml)).toBeNull();
});
