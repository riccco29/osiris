// Lance Node.js (nodejs-mobile) dans le processus de l'application.
// Adapté de nodejs-mobile-react-native (licence MIT) : les arguments doivent être placés dans une zone mémoire contiguë.
#include <jni.h>
#include <android/log.h>
#include <pthread.h>
#include <unistd.h>

#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <string>
#include <vector>

#include "node.h"

static int pipe_stdout[2];
static int pipe_stderr[2];
static pthread_t thread_stdout;
static pthread_t thread_stderr;
static const char* TAG = "PopPartyNode";

static void* pump(int fd, int prio) {
    char buf[2048];
    ssize_t n;
    while ((n = read(fd, buf, sizeof buf - 1)) > 0) {
        if (buf[n - 1] == '\n') --n;
        buf[n] = 0;
        __android_log_write(prio, TAG, buf);
    }
    return nullptr;
}
static void* stdout_thread(void*) { return pump(pipe_stdout[0], ANDROID_LOG_INFO); }
static void* stderr_thread(void*) { return pump(pipe_stderr[0], ANDROID_LOG_ERROR); }

// Redirige stdout / stderr de Node vers logcat (adb logcat -s PopPartyNode).
static void redirect_output() {
    setvbuf(stdout, nullptr, _IONBF, 0);
    pipe(pipe_stdout);
    dup2(pipe_stdout[1], STDOUT_FILENO);
    setvbuf(stderr, nullptr, _IONBF, 0);
    pipe(pipe_stderr);
    dup2(pipe_stderr[1], STDERR_FILENO);
    if (pthread_create(&thread_stdout, nullptr, stdout_thread, nullptr) == 0) pthread_detach(thread_stdout);
    if (pthread_create(&thread_stderr, nullptr, stderr_thread, nullptr) == 0) pthread_detach(thread_stderr);
}

extern "C" JNIEXPORT jint JNICALL
Java_fr_popparty_tv_NodeRunner_startNode(JNIEnv* env, jclass, jobjectArray arguments) {
    const jsize count = env->GetArrayLength(arguments);
    std::vector<std::string> store;
    size_t total = 0;
    for (jsize i = 0; i < count; i++) {
        jstring js = (jstring)env->GetObjectArrayElement(arguments, i);
        const char* c = env->GetStringUTFChars(js, nullptr);
        store.emplace_back(c);
        env->ReleaseStringUTFChars(js, c);
        env->DeleteLocalRef(js);
        total += store.back().size() + 1;
    }
    char* buffer = (char*)calloc(total, 1);
    std::vector<char*> argv;
    char* p = buffer;
    for (auto& s : store) {
        memcpy(p, s.c_str(), s.size() + 1);
        argv.push_back(p);
        p += s.size() + 1;
    }
    redirect_output();
    __android_log_write(ANDROID_LOG_INFO, TAG, "demarrage de Node.js");
    return node::Start((int)argv.size(), argv.data());
}
