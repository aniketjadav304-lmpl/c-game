#include <stdint.h>

static uint32_t score_ticks;

void race_engine_reset(void)
{
    score_ticks = 0;
}

uint32_t race_engine_tick(void)
{
    score_ticks += 1;
    return score_ticks;
}

int32_t race_engine_speed_level(void)
{
    return (int32_t)((score_ticks / 10) / 100);
}

int32_t race_engine_spawn_interval(int32_t base_interval)
{
    int32_t reduction = race_engine_speed_level() * 5;
    int32_t interval = base_interval - reduction;
    return interval < 45 ? 45 : interval;
}

int32_t race_engine_check_collision(
    int32_t player_x,
    int32_t player_y,
    int32_t enemy_x,
    int32_t enemy_y,
    int32_t enemy_width,
    int32_t enemy_height)
{
    return player_x < enemy_x + enemy_width &&
        player_x + 48 > enemy_x &&
        player_y < enemy_y + enemy_height &&
        player_y + 85 > enemy_y;
}
