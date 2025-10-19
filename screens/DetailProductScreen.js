import { View, Text, StyleSheet, TouchableOpacity, Image, Alert, ScrollView } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import AsyncStorage from '@react-native-async-storage/async-storage';

export default function DetailProductScreen({ route, navigation }) {
  const { product } = route.params;
  const [loading, setLoading] = useState(false);

  // Fungsi untuk format tampilan kategori
  const formatCategoryDisplay = (category) => {
    if (!category) return "";
    return category.charAt(0).toUpperCase() + category.slice(1);
  };

  // Format Rupiah
  const formatRupiah = (number) => {
    if (!number) return "0";
    return number.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  };

  // Handle delete product
  const handleDelete = () => {
    Alert.alert(
      "Konfirmasi Hapus",
      `Apakah Anda yakin ingin menghapus "${product.name}"?`,
      [
        { text: "Batal", style: "cancel" },
        { 
          text: "Hapus", 
          style: "destructive", 
          onPress: confirmDelete 
        }
      ]
    );
  };

  const confirmDelete = async () => {
    setLoading(true);
    try {
      const existingProductsJSON = await AsyncStorage.getItem('products');
      const existingProducts = existingProductsJSON ? JSON.parse(existingProductsJSON) : [];
      const updatedProducts = existingProducts.filter(p => p.id !== product.id);
      
      await AsyncStorage.setItem('products', JSON.stringify(updatedProducts));
      
      // Langsung kembali ke Home tanpa alert
      navigation.navigate('Home');
      
    } catch (error) {
      console.error('Error deleting product:', error);
      Alert.alert('Error', 'Gagal menghapus produk: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  // Handle edit product - navigasi ke EditProductScreen
  const handleEdit = () => {
    navigation.navigate('EditProduct', { product });
  };

  return (
    <View style={styles.overlay}>
      <View style={styles.card}>
        <View style={styles.header}>
          <Text style={styles.title}>Detail Produk</Text>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <Ionicons name="close" size={24} color="#333" />
          </TouchableOpacity>
        </View>

        <ScrollView contentContainerStyle={styles.scrollContent}>
          {/* Gambar Produk */}
          <View style={styles.imageSection}>
            <Text style={styles.label}>Gambar Produk :</Text>
            <View style={styles.imageContainer}>
              {product.image ? (
                <Image source={{ uri: product.image }} style={styles.productImage} />
              ) : (
                <View style={styles.noImageContainer}>
                  <Ionicons name="image-outline" size={40} color="#ccc" />
                  <Text style={styles.noImageText}>Tidak ada gambar</Text>
                </View>
              )}
            </View>
          </View>

          {/* Informasi Produk */}
          <View style={styles.infoSection}>
            <View style={styles.infoRow}>
              <Text style={styles.label}>Nama/Isi :</Text>
              <View style={styles.infoValueContainer}>
                <Text style={styles.infoValue}>{product.name}</Text>
              </View>
            </View>

            <View style={styles.infoRow}>
              <Text style={styles.label}>Harga :</Text>
              <View style={styles.infoValueContainer}>
                <Text style={styles.infoValue}>Rp {formatRupiah(product.price)}</Text>
              </View>
            </View>

            <View style={styles.infoRow}>
              <Text style={styles.label}>Kategori :</Text>
              <View style={styles.infoValueContainer}>
                <Text style={styles.infoValue}>{formatCategoryDisplay(product.category)}</Text>
              </View>
            </View>

            <View style={styles.infoRow}>
              <Text style={styles.label}>Tanggal Dibuat :</Text>
              <View style={styles.infoValueContainer}>
                <Text style={styles.infoValue}>
                  {product.createdAt ? new Date(product.createdAt).toLocaleDateString('id-ID', {
                    day: 'numeric',
                    month: 'long', 
                    year: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit'
                  }) : 'Tidak tersedia'}
                </Text>
              </View>
            </View>
          </View>
        </ScrollView>

        {/* Action Buttons */}
        <View style={styles.buttonContainer}>
          <TouchableOpacity 
            style={[styles.deleteButton, loading && styles.buttonDisabled]} 
            onPress={handleDelete}
            disabled={loading}
          >
            <Ionicons name="trash-outline" size={20} color="#fff" />
            <Text style={styles.deleteText}>
              {loading ? 'MENGHAPUS...' : 'HAPUS'}
            </Text>
          </TouchableOpacity>
          
          <TouchableOpacity 
            style={[styles.editButton, loading && styles.buttonDisabled]} 
            onPress={handleEdit}
            disabled={loading}
          >
            <Ionicons name="create-outline" size={20} color="#333" />
            <Text style={styles.editText}>EDIT</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.4)",
    justifyContent: "center",
    alignItems: "center"
  },
  card: {
    width: "85%",
    backgroundColor: "#fff",
    borderRadius: 16,
    padding: 20,
    elevation: 5,
    shadowColor: "#000",
    shadowOpacity: 0.2,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    maxHeight: "80%"
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 20,
    borderBottomWidth: 1,
    borderBottomColor: "#eee",
    paddingBottom: 15
  },
  title: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#333"
  },
  scrollContent: {
    flexGrow: 1
  },
  imageSection: {
    marginBottom: 20
  },
  label: {
    fontSize: 14,
    marginBottom: 8,
    color: "#333",
    fontWeight: "500"
  },
  imageContainer: {
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 10,
    padding: 10,
    backgroundColor: "#f9f9f9",
    alignItems: "center",
    justifyContent: "center",
    height: 200
  },
  productImage: {
    width: '100%',
    height: '100%',
    borderRadius: 8,
    resizeMode: 'contain'
  },
  noImageContainer: {
    alignItems: 'center',
    justifyContent: 'center'
  },
  noImageText: {
    fontSize: 12,
    color: "#999",
    marginTop: 5
  },
  infoSection: {
    marginBottom: 20
  },
  infoRow: {
    marginBottom: 15
  },
  infoValueContainer: {
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 10,
    padding: 12,
    backgroundColor: "#f9f9f9"
  },
  infoValue: {
    fontSize: 14,
    color: "#333",
    fontWeight: "500"
  },
  buttonContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 15,
    gap: 10
  },
  deleteButton: {
    flex: 1,
    backgroundColor: "#FF3B30",
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "center",
    gap: 8
  },
  editButton: {
    flex: 1,
    backgroundColor: "#FFE95C",
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "center",
    gap: 8,
    borderWidth: 1,
    borderColor: "#FFD700"
  },
  buttonDisabled: {
    backgroundColor: "#ccc",
    borderColor: "#999"
  },
  deleteText: {
    fontWeight: "bold",
    color: "#fff",
    fontSize: 14
  },
  editText: {
    fontWeight: "bold",
    color: "#333",
    fontSize: 14
  }
});