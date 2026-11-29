cmake_minimum_required(VERSION 3.10.2)
project(popparty_node)

# NODE_DIR est fourni par Gradle : dossier « libnode » (include/node + bin/<abi>/libnode.so) extrait de nodejs-mobile.
add_library(popparty_node SHARED node-launch.cpp)
target_include_directories(popparty_node PRIVATE ${NODE_DIR}/include/node)

add_library(node SHARED IMPORTED)
set_target_properties(node PROPERTIES IMPORTED_LOCATION ${NODE_DIR}/bin/${ANDROID_ABI}/libnode.so)

find_library(log-lib log)
target_link_libraries(popparty_node node ${log-lib})
