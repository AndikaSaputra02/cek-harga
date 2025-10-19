import { View, Text, TextInput, StyleSheet, TouchableOpacity, Alert, Image, Modal, FlatList } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from 'expo-image-picker';
import { useState, useEffect } from "react";
import AsyncStorage from '@react-native-async-storage/async-storage';

export default function EditProductScreen({ route, navigation }) {
  const { product } = route.params;
  const [selectedImage, setSelectedImage] = useState(product.image || null);
  const [formData, setFormData] = useState({
    name: product.name || '',
    price: product.price ? product.price.toString() : '',
    category: product.category || ''
  });
  const [loading, setLoading] = useState(false);
  const [showCategoryDropdown, setShowCategoryDropdown] = useState(false);
  const [existingCategories, setExistingCategories] = useState([]);

  // Fungsi untuk format Rupiah dengan titik
  const formatRupiah = (value) => {
    // Hapus semua karakter non-digit
    const cleanValue = value.replace(/\D/g, '');
    
    // Format dengan titik setiap 3 digit dari belakang
    if (cleanValue) {
      return cleanValue.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    }
    return '';
  };

  // Fungsi untuk konversi dari format Rupiah ke angka
  const parseRupiah = (formattedValue) => {
    return parseInt(formattedValue.replace(/\./g, '')) || 0;
  };

  // Format harga produk untuk ditampilkan (dari angka ke format Rupiah)
  useEffect(() => {
    if (product.price) {
      const formattedPrice = formatRupiah(product.price.toString());
      setFormData(prev => ({ ...prev, price: formattedPrice }));
    }
  }, [product.price]);

  // Fungsi untuk normalisasi kategori
  const normalizeCategory = (category) => {
    if (!category) return "";
    return category.trim().toLowerCase();
  };

  // Fungsi untuk format tampilan kategori
  const formatCategoryDisplay = (category) => {
    if (!category) return "";
    return category.charAt(0).toUpperCase() + category.slice(1);
  };

  const loadExistingCategories = async () => {
    try {
      const existingProductsJSON = await AsyncStorage.getItem('products');
      const existingProducts = existingProductsJSON ? JSON.parse(existingProductsJSON) : [];
      
      // Group kategori yang sama (case-insensitive)
      const categoryMap = new Map();
      existingProducts.forEach(product => {
        if (product.category) {
          const normalized = normalizeCategory(product.category);
          if (!categoryMap.has(normalized)) {
            categoryMap.set(normalized, product.category); // Simpan versi asli pertama
          }
        }
      });
      
      const categories = Array.from(categoryMap.values());
      setExistingCategories(categories);
    } catch (error) {
      console.error('Error loading categories:', error);
    }
  };

  useEffect(() => {
    loadExistingCategories();
  }, []);

  const pickImage = async (source) => {
    let result;
    if (source === 'gallery') {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Izin diperlukan', 'Izin akses galeri diperlukan.');
        return;
      }
      result = await ImagePicker.launchImageLibraryAsync({ allowsEditing: true, aspect: [4, 3], quality: 0.8 });
    } else {
      const { status } = await ImagePicker.requestCameraPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Izin diperlukan', 'Izin akses kamera diperlukan.');
        return;
      }
      result = await ImagePicker.launchCameraAsync({ allowsEditing: true, aspect: [4, 3], quality: 0.8 });
    }
    if (!result.canceled) setSelectedImage(result.assets[0].uri);
  };

  const showImagePickerOptions = () => {
    Alert.alert("Pilih Gambar", "Pilih sumber gambar:", [
      { text: "Batal", style: "cancel" },
      { text: "Galeri", onPress: () => pickImage('gallery') },
      { text: "Kamera", onPress: () => pickImage('camera') }
    ]);
  };

  const removeImage = () => setSelectedImage(null);

  const handleInputChange = (field, value) => {
    if (field === 'price') {
      // Format nilai harga dengan titik
      const formattedValue = formatRupiah(value);
      setFormData(prev => ({ ...prev, [field]: formattedValue }));
    } else {
      setFormData(prev => ({ ...prev, [field]: value }));
    }
  };
  
  const handleCategorySelect = (category) => { 
    setFormData(prev => ({ ...prev, category })); 
    setShowCategoryDropdown(false); 
  };

  const handleUpdate = async () => {
    if (!formData.name.trim() || !formData.price.trim() || !formData.category.trim()) {
      Alert.alert('Error', 'Harap isi semua field!');
      return;
    }

    // Konversi harga dari format Rupiah ke angka
    const priceValue = parseRupiah(formData.price);
    if (priceValue === 0) {
      Alert.alert('Error', 'Harga harus berupa angka yang valid!');
      return;
    }

    setLoading(true);
    try {
      const updatedProduct = {
        ...product,
        name: formData.name.trim(),
        price: priceValue,
        category: formData.category.trim(),
        image: selectedImage,
        updatedAt: new Date().toISOString()
      };
      
      const existingProductsJSON = await AsyncStorage.getItem('products');
      const existingProducts = existingProductsJSON ? JSON.parse(existingProductsJSON) : [];
      const updatedProducts = existingProducts.map(p => 
        p.id === product.id ? updatedProduct : p
      );
      
      await AsyncStorage.setItem('products', JSON.stringify(updatedProducts));

      // Langsung navigasi ke Home tanpa alert
      navigation.navigate('Home');
      
    } catch (error) {
      console.error('Error updating product:', error);
      Alert.alert('Error', 'Gagal memperbarui produk: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  const renderCategoryItem = ({ item }) => (
    <TouchableOpacity style={styles.categoryItem} onPress={() => handleCategorySelect(item)}>
      <Text style={styles.categoryItemText}>{formatCategoryDisplay(item)}</Text>
    </TouchableOpacity>
  );

  return (
    <View style={styles.overlay}>
      <View style={styles.card}>
        <View style={styles.header}>
          <Text style={styles.title}>Edit Produk</Text>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <Ionicons name="close" size={24} color="#333" />
          </TouchableOpacity>
        </View>

        <Text style={styles.label}>Nama/Isi :</Text>
        <TextInput 
          style={styles.input} 
          placeholder="Masukkan nama produk" 
          placeholderTextColor="#999" 
          value={formData.name} 
          onChangeText={text => handleInputChange('name', text)} 
        />

        <Text style={styles.label}>Harga :</Text>
        <TextInput 
          style={styles.input} 
          placeholder="Masukkan harga" 
          placeholderTextColor="#999" 
          keyboardType="numeric" 
          value={formData.price} 
          onChangeText={text => handleInputChange('price', text)} 
        />

        <Text style={styles.label}>Kategori :</Text>
        <View style={styles.categoryContainer}>
          <TextInput 
            style={[styles.input, styles.categoryInput]} 
            placeholder="Pilih kategori atau buat baru" 
            placeholderTextColor="#999" 
            value={formData.category} 
            onChangeText={text => handleInputChange('category', text)} 
            onFocus={() => setShowCategoryDropdown(true)} 
          />
          <TouchableOpacity style={styles.categoryDropdownButton} onPress={() => setShowCategoryDropdown(!showCategoryDropdown)}>
            <Ionicons name={showCategoryDropdown ? "chevron-up" : "chevron-down"} size={20} color="#555" />
          </TouchableOpacity>
        </View>

        <Modal visible={showCategoryDropdown} transparent animationType="fade" onRequestClose={() => setShowCategoryDropdown(false)}>
          <TouchableOpacity style={styles.dropdownOverlay} activeOpacity={1} onPress={() => setShowCategoryDropdown(false)}>
            <View style={styles.dropdownContainer}>
              <View style={styles.dropdownHeader}>
                <Text style={styles.dropdownTitle}>Pilih Kategori</Text>
                <TouchableOpacity onPress={() => setShowCategoryDropdown(false)}>
                  <Ionicons name="close" size={20} color="#333" />
                </TouchableOpacity>
              </View>
              <FlatList 
                data={existingCategories} 
                renderItem={renderCategoryItem} 
                keyExtractor={(item,index)=>index.toString()} 
                ListEmptyComponent={<Text style={styles.emptyCategoryText}>Belum ada kategori</Text>} 
              />
              <TouchableOpacity style={styles.newCategoryButton} onPress={() => setShowCategoryDropdown(false)}>
                <Ionicons name="add-circle-outline" size={20} color="#007AFF" />
                <Text style={styles.newCategoryText}>Buat Kategori Baru</Text>
              </TouchableOpacity>
            </View>
          </TouchableOpacity>
        </Modal>

        <Text style={styles.label}>Gambar Produk :</Text>
        <TouchableOpacity style={styles.imageContainer} onPress={showImagePickerOptions}>
          {selectedImage ? (
            <View style={styles.imagePreviewContainer}>
              <Image source={{ uri: selectedImage }} style={styles.selectedImage} />
              <TouchableOpacity style={styles.removeButton} onPress={removeImage}>
                <Ionicons name="close-circle" size={20} color="#ff4444" />
              </TouchableOpacity>
            </View>
          ) : (
            <>
              <Ionicons name="image-outline" size={40} color="#ccc" />
              <Text style={styles.imageText}>gambar kosong</Text>
            </>
          )}
        </TouchableOpacity>

        <View style={styles.buttonContainer}>
          <TouchableOpacity style={styles.cancelButton} onPress={() => navigation.goBack()} disabled={loading}>
            <Text style={styles.cancelText}>BATAL</Text>
          </TouchableOpacity>
          <TouchableOpacity 
            style={[styles.saveButton, loading && styles.saveButtonDisabled]} 
            onPress={handleUpdate} 
            disabled={loading}
          >
            <Text style={styles.saveText}>{loading ? 'MEMPERBARUI...' : 'PERBARUI'}</Text>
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
    shadowOffset: { width: 0, height: 2 }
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
  label: {
    fontSize: 14,
    marginTop: 15,
    marginBottom: 8,
    color: "#333",
    fontWeight: "500"
  },
  input: {
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 10,
    padding: 12,
    backgroundColor: "#fff",
    fontSize: 14
  },
  categoryContainer: {
    position: 'relative'
  },
  categoryInput: {
    paddingRight: 40
  },
  categoryDropdownButton: {
    position: 'absolute',
    right: 10,
    top: 12,
    padding: 5
  },
  dropdownOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.4)",
    justifyContent: "center",
    alignItems: "center",
    padding: 20
  },
  dropdownContainer: {
    backgroundColor: "#fff",
    borderRadius: 12,
    width: "80%",
    maxHeight: "60%",
    overflow: "hidden"
  },
  dropdownHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 15,
    borderBottomWidth: 1,
    borderBottomColor: "#eee",
    backgroundColor: "#f9f9f9"
  },
  dropdownTitle: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#333"
  },
  categoryItem: {
    padding: 15,
    borderBottomWidth: 1,
    borderBottomColor: "#f0f0f0"
  },
  categoryItemText: {
    fontSize: 14,
    color: "#333"
  },
  emptyCategoryText: {
    textAlign: "center",
    padding: 20,
    color: "#999",
    fontStyle: "italic"
  },
  newCategoryButton: {
    flexDirection: "row",
    alignItems: "center",
    padding: 15,
    borderTopWidth: 1,
    borderTopColor: "#eee",
    backgroundColor: "#f9f9f9"
  },
  newCategoryText: {
    marginLeft: 10,
    fontSize: 14,
    color: "#007AFF",
    fontWeight: "500"
  },
  imageContainer: {
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 10,
    padding: 20,
    backgroundColor: "#f9f9f9",
    alignItems: "center",
    justifyContent: "center",
    height: 120,
    marginTop: 5
  },
  imagePreviewContainer: {
    width: '100%',
    height: '100%',
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center'
  },
  selectedImage: {
    width: '100%',
    height: '100%',
    borderRadius: 8,
    resizeMode: 'contain'
  },
  removeButton: {
    position: 'absolute',
    top: -10,
    right: -10,
    backgroundColor: 'white',
    borderRadius: 10,
    padding: 2
  },
  imageText: {
    fontSize: 12,
    color: "#999",
    marginTop: 5
  },
  buttonContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 25,
    gap: 10
  },
  cancelButton: {
    flex: 1,
    backgroundColor: "#f0f0f0",
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#ddd"
  },
  cancelText: {
    fontWeight: "bold",
    color: "#333",
    fontSize: 14
  },
  saveButton: {
    flex: 1,
    backgroundColor: "#FFE95C",
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#FFD700"
  },
  saveButtonDisabled: {
    backgroundColor: "#ccc",
    borderColor: "#999"
  },
  saveText: {
    fontWeight: "bold",
    color: "#333",
    fontSize: 14
  }
});