# pakku fork init

Initialize a fork from a parent Git repository

## Usage

<snippet id="snippet-cmd">

<var name="cmd">fork init</var>
<var name="params">[&lt;options&gt;] </var>
<include from="_template_cmd.md" element-id="template-cmd"/>

</snippet>

## Options

<snippet id="snippet-options-all">

<snippet id="snippet-options">

`--git-url`
: Git URL of the parent repository

`--from-current`
: Use the current repository's remote as parent

`--from-path`
: Use an existing local repository as parent

`--ref-name`
: Branch, tag or commit to track

`--ref-type`
: Type of ref to track

`--remote`
: Remote name

</snippet>

`-h`, `--help`
: Show the help message and exit

</snippet>
