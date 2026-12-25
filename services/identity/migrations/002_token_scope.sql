-- An assistant token opens the MCP server and nothing else.
alter table tokens add column scope text not null default 'full' check (scope in ('full', 'assistant'));
