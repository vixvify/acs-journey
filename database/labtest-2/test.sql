-- อัสนาวี อีซอ 68090500429

use sakila;

-- no.1

select film_id, title, length
from film
where length > (
	select avg(length)
    from film
) order by length desc;

-- no.2

select film_id, title, rental_rate
from film
where film_id not in (
	select film_id
    from film
    join film_category using(film_id)
    join category using(category_id)
    where name = 'Action'
) and rental_rate < any (
	select rental_rate
    from film
	join film_category using(film_id)
    join category using(category_id)
    where name = 'Action'
);

-- no.3

select actor_id, first_name, last_name,
	case
		when actor_id in (
			select actor_id
            from actor
            join film_actor using(actor_id)
			join film_category using(film_id)
			join category using(category_id)
            where name = 'Comedy'
        ) then 'YES'
        else 'NO'
	end as has_comedy,
    case
		when actor_id in (
			select actor_id
            from actor
            join film_actor using(actor_id)
			join film_category using(film_id)
			join category using(category_id)
            where name = 'Horror'
        ) then 'YES'
        else 'NO'
	end as has_horror
from actor
join film_actor using(actor_id)
join film_category using(film_id)
join category using(category_id)
group by actor_id;

-- no.4

select film_id, title,
count(rental_id) as total_rentals,
count(return_date) as returned_count,
count((	select s.rental_id
	from rental s
	join inventory using(inventory_id)
	join film using(film_id)
    where r.rental_id = s.rental_id
    and return_date is null
)) as pending_count,
(count(return_date) / count(rental_id)) * 100 as return_rate,
	case
		when count(rental_id) = 0 then 'No Rentals'
        when (count(return_date) / count(rental_id)) * 100 = 100 then 'Complete'
        when (count(return_date) / count(rental_id)) * 100 >= 90 and 
        (count(return_date) / count(rental_id)) * 100 < 100 then 'Good'
        when (count(return_date) / count(rental_id)) * 100 < 90 then 'Needs Attention'
		end as return_level
from rental r
join inventory using(inventory_id)
join film using(film_id)
group by film_id, title;

-- no.5

create index idx_actor_lastname on actor(last_name);
show index from actor;

explain format=traditional
select actor_id, first_name, last_name
from actor
where last_name = 'GUINESS';

-- no.6

explain analyze 
select * from rental
where customer_id = 50
and rental_date >= '2005-08-01'
and rental_date < '2005-09-01';

create index idx_customer_rental_date on rental(customer_id, rental_date);

explain analyze
select * from rental
where customer_id = 50
and rental_date >= '2005-08-01'
and rental_date < '2005-09-01';

-- ผลลัพธ์คือ ก่อนมีการใช้ index optimizer จะเลือกใช้ index ของ FK customer_id ซึ่งจะใช้ cost มากกว่า เมื่อมีการสร้าง index ที่มีทั้ง customer_id และ rental_date ทำให้ใช้ cost น้อยกว่า 
-- เหตุผลที่เลือก customer_id เป็นลำดับแรกก่อน rental_date เพราะ query ที่ใช้มีการกรองผลลัพธ์ของ customer_id ก่อน ซึ่งทำให้ index ที่มีคอลัมน์แรกเป็น customer_id สามารถค้นหาข้อมูลลูกค้าด้วย id ได้ก่อน จึงค่อยค้นหาข้อมูลตามเวลาการเช่า ซึ่งมีประสิทธิภาพกว่า ตามหลัก leftmost prefix

-- no.7

with recursive nums as (
	select 1 as n
    union all
    select n+1
    from nums
    where n < 10
),
film_rental as (
	select rental_id, film_id, rental_date, return_date
    from rental
    join inventory using(inventory_id)
    join film using(film_id)
)
select nums.n as duration_days, 
count(distinct film_id) as film_count
from film_rental
right join nums on nums.n = datediff(return_date, rental_date)
group by nums.n;

-- no.8

with film_rental as (
	select film_id, title, category_id, name, count(rental_id) as rental_count
    from film
    join film_category using(film_id)
    join category using(category_id)
    left join inventory using(film_id)
    left join rental using(inventory_id)
    group by film_id,category_id
),
ranked_film as (
	select category_id, max(rental_count) as max_rental
    from film_rental
    group by category_id
)
select category_id, name, film_id, title, rental_count
from film_rental f
where rental_count >= (
	select max_rental
    from ranked_film r
    where f.category_id = r.category_id
);

-- no.9

create view exam_v_customer_masked as
select customer_id, first_name, last_name, 
	case
		when concat(substr(email, 1, 3), '*****', substr(email, -19, 19)) is null then 'Not Provided'
        when substr(email, -19, 19) not like '@%' then 'Invalid Email'
        when concat(substr(email, 1, 3), '*****', substr(email, -19, 19)) is not null then 
			concat(substr(email, 1, 3), '*****', substr(email, -19, 19))
	end as email
from customer;

select * from exam_v_customer_masked;

-- no.10

create table exam_customer_64 as
select customer_id, first_name, last_name, active
from customer;

create view exam_v_active_64 as
select * from exam_customer_64
where active = 1;

select * from exam_v_active_64;