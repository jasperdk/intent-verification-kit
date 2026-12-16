/**
 * `config.toml` texts and the answer Codex's own reading gives for each: whether hooks are
 * off. The answers for the forms that set the feature were taken from Codex 0.166 (`codex
 * features list` with each text as the config); the texts that leave hooks on set nothing
 * Codex reads as the feature.
 */

/** Texts Codex reads as turning hooks off, one per form of key, table header, string and inline table. */
export const OFF: Record<string, string> = {
  'a plain table': '[features]\nhooks = false\n',
  'the alias': '[features]\ncodex_hooks = false\n',
  'a dotted key at the top': 'model = "x"\nfeatures.hooks = false\n',
  'an inline table': 'features = { hooks = false }\n',
  'a quoted header and key': '["features"]\n"hooks" = false\n',
  'a literal-string key': "[features]\n'hooks' = false\n",
  'spaces around dots': '[ features ]\nhooks=false\n',
  'tabs': '[features]\n\thooks\t=\tfalse\n',
  'line ends of CRLF': '[features]\r\nhooks = false\r\n',
  'a byte-order mark': '\uFEFF[features]\nhooks = false\n',
  'a trailing comment': '[features] # the features\nhooks = false # off\n',
  'an escape in a key': '[features]\n"\\u0068ooks" = false\n',
  'an escape in a header': '["\\u0066eatures"]\nhooks = false\n',
  'a multi-line basic string before the key': 'developer_instructions = """\n[x]\n"""\nfeatures.hooks = false\n',
  'a multi-line literal string before the key': "developer_instructions = '''\n[x]\n'''\nfeatures.hooks = false\n",
  'an inline table over several lines': 'features = {\n  hooks = false\n}\n',
};

/** Plain texts Codex reads as leaving hooks on. */
export const ON: Record<string, string> = {
  'no config': '',
  'only a model': 'model = "gpt-5"\n',
  'hooks on': '[features]\nhooks = true\n',
  'hooks on in an inline table': 'features = { hooks = true }\n',
  'the setting in a comment': '# [features]\n# hooks = false\nmodel = "x"\n',
  'the setting in a string': 'developer_instructions = "[features]\\nhooks = false"\n',
  'the setting in a multi-line string': 'developer_instructions = """\n[features]\nhooks = false\n"""\n',
  'another feature off': '[features]\nweb_search = false\n',
};

/**
 * A valid text Codex reads as leaving hooks on, in a form the reader does not read: a
 * multi-line basic string with a line-ending backslash.
 */
export const VALID_UNREAD = 'developer_instructions = """\\\n  one line \\\n  """\n[features]\nhooks = true\n';

/** Texts that are not TOML Codex reads exactly: the reader reads each as off. */
export const UNREADABLE: Record<string, string> = {
  'an unknown escape in a key': '[features]\n"\\qhooks" = true\n',
  'an unclosed string': 'model = "x\n[features]\nhooks = true\n',
  'an unclosed inline table': 'features = { hooks = true\n',
  'a lone carriage return': '[features]\rhooks = true\n',
  'a hooks value that is not a boolean': '[features]\nhooks = "false"\n',
  'the line-ending backslash': VALID_UNREAD,
};
