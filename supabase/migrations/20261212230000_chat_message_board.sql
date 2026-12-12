-- Chat message board: every website chat is saved here and shown in Admin > Chats.
-- Safe to run more than once. Creates new tables and functions only; drops nothing.
--
-- Visitors never read or write these tables directly. The browser calls two
-- capped SECURITY DEFINER functions with a per-chat secret, so nobody can read
-- or add to someone else's chat. Only admins can read the board.

CREATE TABLE IF NOT EXISTS public.chat_conversations (
  id uuid PRIMARY KEY,
  secret_hash text NOT NULL,
  visitor_name text,
  visitor_contact text,
  page text,
  order_relevant boolean NOT NULL DEFAULT false,
  needs_follow_up boolean NOT NULL DEFAULT false,
  handed_off boolean NOT NULL DEFAULT false,
  status text NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'seen', 'done')),
  ip_hash text,
  message_count int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  last_message_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS chat_conversations_last_idx ON public.chat_conversations (last_message_at DESC);

CREATE TABLE IF NOT EXISTS public.chat_messages (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  conversation_id uuid NOT NULL REFERENCES public.chat_conversations(id) ON DELETE CASCADE,
  role text NOT NULL CHECK (role IN ('user', 'assistant')),
  content text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS chat_messages_conversation_idx ON public.chat_messages (conversation_id, id);

ALTER TABLE public.chat_conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chat_messages ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.chat_conversations, public.chat_messages FROM anon;
GRANT SELECT, UPDATE, DELETE ON public.chat_conversations TO authenticated;
GRANT SELECT, DELETE ON public.chat_messages TO authenticated;
GRANT ALL ON public.chat_conversations, public.chat_messages TO service_role;

DROP POLICY IF EXISTS "Admins read chats" ON public.chat_conversations;
CREATE POLICY "Admins read chats" ON public.chat_conversations FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));
DROP POLICY IF EXISTS "Admins update chats" ON public.chat_conversations;
CREATE POLICY "Admins update chats" ON public.chat_conversations FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));
DROP POLICY IF EXISTS "Admins delete chats" ON public.chat_conversations;
CREATE POLICY "Admins delete chats" ON public.chat_conversations FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'admin'));
DROP POLICY IF EXISTS "Admins read chat messages" ON public.chat_messages;
CREATE POLICY "Admins read chat messages" ON public.chat_messages FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));
DROP POLICY IF EXISTS "Admins delete chat messages" ON public.chat_messages;
CREATE POLICY "Admins delete chat messages" ON public.chat_messages FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'admin'));

-- Save new chat lines. _messages is a JSON array of {"role": "user"|"assistant", "content": "..."}.
-- _flags may hold {"order": true, "follow_up": true, "handoff": true}; flags only ever switch on.
CREATE OR REPLACE FUNCTION public.chat_log(_conversation uuid, _secret uuid, _page text, _messages jsonb, _flags jsonb DEFAULT '{}'::jsonb)
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_hash text := md5('ccgc-chat:' || _secret::text);
  v_row public.chat_conversations%ROWTYPE;
  v_ip text;
  v_ip_hash text;
  v_msg jsonb;
  v_n int := 0;
BEGIN
  IF _conversation IS NULL OR _secret IS NULL THEN RAISE EXCEPTION 'Missing chat id.'; END IF;
  IF jsonb_typeof(coalesce(_messages, '[]'::jsonb)) <> 'array' OR jsonb_array_length(coalesce(_messages, '[]'::jsonb)) > 10 THEN
    RAISE EXCEPTION 'Too many lines at once.';
  END IF;

  SELECT * INTO v_row FROM public.chat_conversations WHERE id = _conversation;
  IF NOT FOUND THEN
    v_ip := split_part(coalesce(current_setting('request.headers', true)::json->>'x-forwarded-for', ''), ',', 1);
    v_ip_hash := CASE WHEN btrim(v_ip) = '' THEN NULL ELSE md5('ccgc-chat-ip:' || btrim(v_ip)) END;
    IF v_ip_hash IS NOT NULL AND (SELECT count(*) FROM public.chat_conversations WHERE ip_hash = v_ip_hash AND created_at > now() - interval '1 hour') >= 20 THEN
      RAISE EXCEPTION 'Too many chats from here. Please try again later.';
    END IF;
    IF (SELECT count(*) FROM public.chat_conversations WHERE created_at > now() - interval '1 hour') >= 300 THEN
      RAISE EXCEPTION 'The chat is very busy. Please try again later.';
    END IF;
    INSERT INTO public.chat_conversations (id, secret_hash, page, ip_hash)
    VALUES (_conversation, v_hash, left(coalesce(_page, ''), 200), v_ip_hash)
    RETURNING * INTO v_row;
  ELSIF v_row.secret_hash <> v_hash THEN
    RAISE EXCEPTION 'Not your chat.';
  END IF;

  IF v_row.message_count >= 200 THEN RETURN 'full'; END IF;

  FOR v_msg IN SELECT * FROM jsonb_array_elements(coalesce(_messages, '[]'::jsonb)) LOOP
    IF (v_msg->>'role') IN ('user', 'assistant') AND btrim(coalesce(v_msg->>'content', '')) <> '' THEN
      INSERT INTO public.chat_messages (conversation_id, role, content)
      VALUES (_conversation, v_msg->>'role', left(btrim(v_msg->>'content'), 1200));
      v_n := v_n + 1;
    END IF;
  END LOOP;

  UPDATE public.chat_conversations SET
    message_count = message_count + v_n,
    last_message_at = CASE WHEN v_n > 0 THEN now() ELSE last_message_at END,
    order_relevant = order_relevant OR coalesce((_flags->>'order')::boolean, false),
    needs_follow_up = needs_follow_up OR coalesce((_flags->>'follow_up')::boolean, false),
    handed_off = handed_off OR coalesce((_flags->>'handoff')::boolean, false),
    status = CASE WHEN v_n > 0 AND status = 'done' THEN 'new' ELSE status END
  WHERE id = _conversation;
  RETURN 'ok';
END $$;

-- The visitor's optional name and contact, typed in the box above the chat.
CREATE OR REPLACE FUNCTION public.chat_set_contact(_conversation uuid, _secret uuid, _name text, _contact text)
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_name text := nullif(left(btrim(coalesce(_name, '')), 80), '');
  v_contact text := nullif(left(btrim(coalesce(_contact, '')), 120), '');
BEGIN
  UPDATE public.chat_conversations
     SET visitor_name = coalesce(v_name, visitor_name),
         visitor_contact = coalesce(v_contact, visitor_contact),
         status = CASE WHEN status = 'done' THEN 'new' ELSE status END
   WHERE id = _conversation AND secret_hash = md5('ccgc-chat:' || _secret::text);
  IF NOT FOUND THEN RAISE EXCEPTION 'Chat not found.'; END IF;
  RETURN 'ok';
END $$;

REVOKE ALL ON FUNCTION public.chat_log(uuid, uuid, text, jsonb, jsonb) FROM public;
REVOKE ALL ON FUNCTION public.chat_set_contact(uuid, uuid, text, text) FROM public;
GRANT EXECUTE ON FUNCTION public.chat_log(uuid, uuid, text, jsonb, jsonb) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.chat_set_contact(uuid, uuid, text, text) TO anon, authenticated;
