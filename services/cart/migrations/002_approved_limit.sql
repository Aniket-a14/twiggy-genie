-- An approval to go over budget holds only while the limit it was given against has not tightened.
alter table carts add column approved_limit_paise integer;
