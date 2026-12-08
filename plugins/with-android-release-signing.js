const { withAppBuildGradle } = require("expo/config-plugins");

const signingBlock = `
// @generated begin yemtion-release-signing
def yemtionSigningFile = rootProject.file("../.credentials/android-release.properties")
def yemtionSigning = new Properties()
if (yemtionSigningFile.exists()) {
    yemtionSigningFile.withInputStream { yemtionSigning.load(it) }
}

android {
    signingConfigs {
        yemtionRelease {
            if (yemtionSigningFile.exists()) {
                storeFile rootProject.file(yemtionSigning["storeFile"])
                storePassword yemtionSigning["storePassword"]
                keyAlias yemtionSigning["keyAlias"]
                keyPassword yemtionSigning["keyPassword"]
            }
        }
    }
    buildTypes {
        release {
            signingConfig signingConfigs.yemtionRelease
        }
    }
}

gradle.taskGraph.whenReady { graph ->
    if (!yemtionSigningFile.exists() && graph.allTasks.any {
        it.project == project && it.name.toLowerCase().contains("release")
    }) {
        throw new GradleException("Missing .credentials/android-release.properties; see hiduck/doc/Expo打包APK环境清单.md")
    }
}
// @generated end yemtion-release-signing
`;

module.exports = function withAndroidReleaseSigning(config) {
  return withAppBuildGradle(config, (config) => {
    if (config.modResults.language !== "groovy") {
      throw new Error("Yemtion release signing requires a Groovy app/build.gradle.");
    }
    config.modResults.contents =
      config.modResults.contents.replace(
        /\n\/\/ @generated begin yemtion-release-signing[\s\S]*?\/\/ @generated end yemtion-release-signing\n?/g,
        ""
      ) + signingBlock;
    return config;
  });
};
