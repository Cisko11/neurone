-- Neurone — droits du rôle service_role
-- Les tables créées hors du tableau de bord Supabase ne reçoivent pas toujours les droits par défaut.
-- Les scripts d'administration (seed, create-admin) utilisent la clé secrète (service_role).

grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;
grant execute on all functions in schema public to service_role;

alter default privileges in schema public grant all on tables to service_role;
alter default privileges in schema public grant all on sequences to service_role;
alter default privileges in schema public grant execute on functions to service_role;
