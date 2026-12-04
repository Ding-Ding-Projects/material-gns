/* Settings store for running Asus router firmware outside its hardware.
 *
 * On the router, settings ("nvram") live in a Broadcom kernel driver. A lab
 * machine has no such driver, so this library answers the same calls from a
 * folder: one file per setting. It is installed in front of the firmware's own
 * libnvram.so and libwlcsm.so, which stay in place for everything else.
 */
#include <dirent.h>
#include <fcntl.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <unistd.h>

#define STORE "/nvdata"
#define NAME_MAX_LEN 256
#define BUCKETS 1024

struct entry { struct entry *next; char *name; char *value; };
static struct entry *table[BUCKETS];

static unsigned hash(const char *s) {
    unsigned h = 5381;
    while (*s) h = h * 33 + (unsigned char)*s++;
    return h % BUCKETS;
}

/* File name for a setting. '/' and '%' cannot be used as they are. */
static int path_for(const char *name, char *out, size_t size) {
    size_t at = (size_t)snprintf(out, size, "%s/", STORE);
    if (!name || !*name || strlen(name) >= NAME_MAX_LEN) return -1;
    for (; *name; name++) {
        if (at + 4 >= size) return -1;
        if (*name == '/' || *name == '%' || (*name == '.' && out[at - 1] == '/'))
            at += (size_t)snprintf(out + at, size - at, "%%%02X", (unsigned char)*name);
        else out[at++] = *name;
    }
    out[at] = 0;
    return 0;
}

static char *read_file(const char *path) {
    int fd = open(path, O_RDONLY | O_CLOEXEC);
    size_t size = 0, room = 256;
    char *data;
    ssize_t got;
    if (fd < 0) return NULL;
    data = malloc(room);
    while (data && (got = read(fd, data + size, room - size - 1)) > 0) {
        size += (size_t)got;
        if (size + 1 >= room) data = realloc(data, room *= 2);
    }
    close(fd);
    if (data) data[size] = 0;
    return data;
}

/* Callers keep the returned pointer, so a value stays valid until it changes. */
static char *lookup(const char *name) {
    char path[NAME_MAX_LEN * 3 + 16];
    struct entry *e;
    char *now;
    unsigned h;
    if (path_for(name, path, sizeof path)) return NULL;
    now = read_file(path);
    h = hash(name);
    for (e = table[h]; e; e = e->next) if (!strcmp(e->name, name)) break;
    if (!now) return NULL;
    if (e && !strcmp(e->value, now)) { free(now); return e->value; }
    if (!e) {
        e = malloc(sizeof *e);
        if (!e) { free(now); return NULL; }
        e->name = strdup(name);
        e->next = table[h];
        table[h] = e;
    }
    e->value = now; /* the old text is left alone: someone may still hold it */
    return now;
}

static int remove_setting(const char *name) {
    char path[NAME_MAX_LEN * 3 + 16];
    if (path_for(name, path, sizeof path)) return -1;
    unlink(path);
    return 0;
}

static int store(const char *name, const char *value) {
    char path[NAME_MAX_LEN * 3 + 16], draft[NAME_MAX_LEN * 3 + 48];
    size_t size;
    int fd;
    if (!value) return remove_setting(name);
    if (path_for(name, path, sizeof path)) return -1;
    snprintf(draft, sizeof draft, "%s/.new.%d", STORE, (int)getpid());
    fd = open(draft, O_WRONLY | O_CREAT | O_TRUNC | O_CLOEXEC, 0600);
    if (fd < 0) return -1;
    size = strlen(value);
    if (write(fd, value, size) != (ssize_t)size) { close(fd); unlink(draft); return -1; }
    close(fd);
    return rename(draft, path);
}

static int from_hex(int c) { return c <= '9' ? c - '0' : (c | 32) - 'a' + 10; }

static int all(char *buf, int count) {
    DIR *dir = opendir(STORE);
    struct dirent *item;
    int at = 0;
    if (!buf || count < 2) return -1;
    buf[0] = buf[1] = 0;
    if (!dir) return 0;
    while ((item = readdir(dir))) {
        char path[NAME_MAX_LEN * 3 + 16], name[NAME_MAX_LEN], *value;
        const char *s = item->d_name;
        size_t n = 0, need;
        if (s[0] == '.') continue;
        for (; *s && n + 1 < sizeof name; s++) {
            if (*s == '%' && s[1] && s[2]) { name[n++] = (char)(from_hex(s[1]) * 16 + from_hex(s[2])); s += 2; }
            else name[n++] = *s;
        }
        name[n] = 0;
        snprintf(path, sizeof path, "%s/%s", STORE, item->d_name);
        value = read_file(path);
        if (!value) continue;
        need = n + 1 + strlen(value) + 1;
        if (at + (int)need + 1 < count) at += snprintf(buf + at, need, "%s=%s", name, value) + 1;
        free(value);
    }
    closedir(dir);
    buf[at] = 0;
    return 0;
}

static int bit_get(const char *name, int bit) {
    char *value = lookup(name);
    return value ? (int)((strtoul(value, NULL, 16) >> bit) & 1) : 0;
}

static int bit_set(const char *name, int bit, int on) {
    char *value = lookup(name), text[16];
    unsigned long bits = value ? strtoul(value, NULL, 16) : 0;
    bits = on ? bits | (1UL << bit) : bits & ~(1UL << bit);
    snprintf(text, sizeof text, "%lx", bits);
    return store(name, text);
}

char *nvram_get(const char *name) { return lookup(name); }
int nvram_set(const char *name, const char *value) { return store(name, value); }
int nvram_unset(const char *name) { return remove_setting(name); }
int nvram_commit(void) { sync(); return 0; }
int nvram_getall(char *buf, int count) { return all(buf, count); }
int nvram_get_bitflag(const char *name, int bit) { return bit_get(name, bit); }
int nvram_set_bitflag(const char *name, int bit, int on) { return bit_set(name, bit, on); }
int nvram_kset(const char *name, const char *value) { return store(name, value); }
int nvram_kcommit(void) { sync(); return 0; }

char *wlcsm_nvram_get(char *name) { return lookup(name); }
int wlcsm_nvram_set(char *name, char *value) { return store(name, value); }
int wlcsm_nvram_unset(char *name) { return remove_setting(name); }
int wlcsm_nvram_commit(void) { sync(); return 0; }
int wlcsm_nvram_getall(char *buf, int count) { return all(buf, count); }
int wlcsm_nvram_get_bitflag(char *name, int bit) { return bit_get(name, bit); }
int wlcsm_nvram_set_bitflag(char *name, int bit, int on) { return bit_set(name, bit, on); }
void wlcsm_nvram_release_all(void) {}
int wlcsm_init(void) { return 0; }
int _wlcsm_init(void) { return 0; }
int wlcsm_reinit(void) { return 0; }
void wlcsm_shutdown(void) {}
