-- Permite que o script de admin (service role, sem auth.uid) defina o cargo.
-- Jogadores logados continuam sem poder se promover.
create or replace function protect_role() returns trigger language plpgsql as $$
begin
  if new.role is distinct from old.role and auth.uid() is not null and not is_admin() then
    raise exception 'Somente administradores podem alterar cargos';
  end if;
  return new;
end $$;
