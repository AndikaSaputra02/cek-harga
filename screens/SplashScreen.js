import React, { useEffect } from "react";
import { View, Text, StyleSheet, Image } from "react-native";

// Impor file gambar ikon dari folder assets
import listIcon from "../assets/logo.png";

export default function SplashScreen({ navigation }) {
  useEffect(() => {
    // Jalankan navigasi setelah 3 detik
    const timer = setTimeout(() => {
      navigation.replace('Home');
    }, 2000); // 3000 milidetik = 3 detik

    // Hapus timer jika komponen di-unmount sebelum navigasi
    return () => clearTimeout(timer);
  }, [navigation]);

  return (
    <View style={styles.container}>
      <Image
        source={listIcon}
        style={styles.icon}
        resizeMode="contain"
      />
      <Text style={styles.logo}>DAFTAR HARGA BARANG</Text>
      <Text style={styles.logo}>KEDAI MAK LONG ITA😎</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#FFE95C",
    justifyContent: "center",
    alignItems: "center",
  },
  logo: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#000",
  },
  icon: {
    width: 50,
    height: 50,
    marginBottom: 10,
  },
});