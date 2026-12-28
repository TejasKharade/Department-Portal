module.exports = [
  {
    title: "Experiment 1",
    description: `Image Preprocessing Pipeline
Develop a pipeline for noise removal, contrast enhancement (CLAHE), and normalization on medical images; evaluate using PSNR/SSIM on webcam feeds.`
  },
  {
    title: "Experiment 2",
    description: `Multi-Scale Edge Detection
Implement and fuse Canny/Sobel with HED for edge detection on Berkeley dataset; compute precision-recall curves.`
  },
  {
    title: "Experiment 3",
    description: `Feature Extraction & Matching
Extract HOG/LBP/ORB features and match keypoints using FLANN on Oxford Buildings dataset; benchmark matching accuracy.`
  },
  {
    title: "Experiment 4",
    description: `Classical ML with XAI
Train k-NN/SVM/RF classifiers on CIFAR-10 subset; apply SHAP/LIME to explain predictions and compare F1-scores.`
  },
  {
    title: "Experiment 5",
    description: `Dimensionality Reduction
Apply PCA/t-SNE/UMAP to MNIST/CIFAR features; visualize clusters and measure Silhouette scores.`
  },
  {
    title: "Experiment 6",
    description: `MLP to CNN Implementation
Build MLP baseline then CNN (ResNet-18) for CIFAR-10; analyze layers' impact achieving >85% accuracy.`
  },
  {
    title: "Experiment 7",
    description: `Vision Transformer Fine-Tuning
Fine-tune ViT-B/16 on Flowers-102; compare with CNN baseline using attention visualization.`
  },
  {
    title: "Experiment 8",
    description: `Efficient Transfer Learning
Fine-tune MobileNetV3 on Indian traffic signs; quantize with TensorFlow Lite for Raspberry Pi deployment.`
  },
  {
    title: "Experiment 9",
    description: `YOLOv8 Object Detection
Train YOLOv8 on COCO subset with DeepSORT tracking; evaluate mAP@0.5 on video streams.`
  },
  {
    title: "Experiment 10",
    description: `CLIP Multimodal Retrieval
Implement zero-shot image-text retrieval with CLIP on MS-COCO; test on "Pune traffic" queries with bias analysis`
  }
];