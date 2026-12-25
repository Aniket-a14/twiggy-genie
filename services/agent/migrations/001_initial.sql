create table conversations (
  id uuid primary key,
  user_id uuid not null,
  title text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index conversations_by_user on conversations (user_id, updated_at desc);

create table messages (
  id bigint generated always as identity primary key,
  conversation_id uuid not null references conversations (id) on delete cascade,
  -- A model message, including tool calls and results, so later turns keep the context.
  message jsonb not null,
  created_at timestamptz not null default now()
);
create index messages_by_conversation on messages (conversation_id, id);

-- The one question awaiting a yes or no. Written by code, never by the model.
create table pending_actions (
  conversation_id uuid primary key references conversations (id) on delete cascade,
  action jsonb not null,
  expires_at timestamptz not null
);

create table tool_calls (
  id bigint generated always as identity primary key,
  conversation_id uuid not null references conversations (id) on delete cascade,
  tool text not null,
  outcome text not null,
  milliseconds integer not null,
  created_at timestamptz not null default now()
);

create table llm_usage (
  id bigint generated always as identity primary key,
  conversation_id uuid not null references conversations (id) on delete cascade,
  model text,
  model_calls integer not null,
  input_tokens integer not null,
  output_tokens integer not null,
  milliseconds integer not null,
  created_at timestamptz not null default now()
);
