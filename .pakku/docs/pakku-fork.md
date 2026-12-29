# pakku fork

Manage a forked parent modpack

## Usage

<snippet id="snippet-cmd">

<var name="cmd">fork</var>
<var name="params">[&lt;options&gt;] </var>
<include from="_template_cmd.md" element-id="template-cmd"/>

</snippet>


## Subcommands

[`init`](pakku-fork-init.md)
: Initialize a fork from a parent Git repository

[`sync`](pakku-fork-sync.md)
: Sync the immutable parent checkout

[`show`](pakku-fork-show.md)
: Show fork configuration

[`unset`](pakku-fork-unset.md)
: Remove fork configuration and parent checkout

[`promote`](pakku-fork-promote.md)
: Copy parent projects into the local lock file

[`exclude`](pakku-fork-exclude.md)
: Exclude parent projects from exports

[`include`](pakku-fork-include.md)
: Re-include excluded parent projects

## Options

<snippet id="snippet-options-all">

`-h`, `--help`
: Show the help message and exit

</snippet>
