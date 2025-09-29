import { Component, Inject, OnInit, PLATFORM_ID } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators, FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { MachineService } from '../../services/machine.service';

@Component({
     selector: 'app-machines',
     standalone: true,                         // Recommended for Angular standalone components
     imports: [CommonModule, ReactiveFormsModule, FormsModule],
     templateUrl: './machines.component.html',
     styleUrls: ['./machines.component.css']
})
export class MachinesComponent implements OnInit {
     showAddMachineModal = false;
     machineForm: FormGroup;

     selectedMainImage: File | null = null;
     selectedSupportingImages: File[] = [];
     supportingImagePreviews: string[] = [];
     mainImagePreview: string | null = null;

     selectedImageIndex: number = 0;
     isImageModalOpen: boolean = false;
     modalImageList: string[] = [];

     machines: any[] = [];
     selectedSort: string = 'lastModifiedDate';
     sortOrder: string = 'asc'; // default to ascending

     isLoading = false;
     // Pagination
     currentPage = 1;
     pageSize = 12; // 12 cards per page
     paginatedMachines: any[] = [];
     totalPages = 0;

     editingMachineId: number | null = null;

     showViewModal: boolean = false;
     selectedMachine: any = null;

     showBuyModal = false;
     selectedMachineId: number | null = null;
     buyForm: FormGroup;

     isLoggedIn = false;

     selectedCategory: string = ''; // '' means "All" (default)
     
     private isBrowser: boolean;

     // Category options for checkboxes
     categoryOptions: string[] = [
          'Offset machines',
          'Prepress machines',
          'Postpress machines',
          'Spare parts',
          'Other'
     ];

     allMachines: any[] = []; // Store all machines fetched from backend

     constructor(private fb: FormBuilder, private machineService: MachineService, @Inject(PLATFORM_ID) private platformId: Object) {
          this.isBrowser = isPlatformBrowser(this.platformId);

          this.machineForm = this.fb.group({
               name: ['', Validators.required],
               number_of_colors: [0, [Validators.required, Validators.min(1)]],
               model: ['', Validators.required],
               type: ['', Validators.required],
               category: ['', Validators.required],
               printing_size: ['', Validators.required],
               year_of_manufacture: [null, [Validators.required, Validators.min(1900), Validators.max(new Date().getFullYear())]],
               max_speed: [null, [Validators.required, Validators.min(1)]],
               power_supply: [null, [Validators.required, Validators.min(1)]],
               control_system: ['', Validators.required],
               description: ['', [Validators.required, Validators.minLength(10)]],
               availability: ['', Validators.required],
               working_condition: ['', Validators.required],
               service_history: ['', Validators.required],
               price: ['', [Validators.required, Validators.pattern(/^\d+$/)]],
               price_negotiable: [true]

          });

          this.buyForm = this.fb.group({
               BuyerName: ['', Validators.required],
               BuyerPhone: ['', [Validators.required, Validators.pattern(/^\d+$/)]],
               BuyerEmail: ['', [Validators.required, Validators.email]]
          });
     }

     ngOnInit() {
          this.loadMachines();
          if (this.isBrowser) { 
               this.isLoggedIn = !!sessionStorage.getItem('jwtToken');
          }
          this.fetchMachines();     
     }

     loadMachines() {
          this.isLoading = true;
          this.machineService.getMachines().subscribe({
               next: (data) => {
                    this.machines = data;
                    this.sortMachines();
                    this.updatePagination();
                    this.isLoading = false;
               },
               error: () => {
                    this.isLoading = false;
                    if (typeof window !== 'undefined') {
                         alert('Failed to load machines.');
                    } else {
                         console.log('Failed to load machines (server-side).');
                    }
               }
          });
     }

     fetchMachines() {
          this.machineService.getMachines().subscribe({
               next: (data) => {
                    this.allMachines = data;
                    this.filterMachines();
               },
               error: () => {
                    // handle error
               }
          });
     }

     // Category checkbox change handler
     onCategoryCheckboxChange(category: string) {
          if (this.selectedCategory === category) {
               // Deselect if already selected (show all)
               this.selectedCategory = '';
          } else {
               // Select new category
               this.selectedCategory = category;
          }
          this.filterMachines();
     }

     // filterMachines logic (update to use '' for all)
     filterMachines() {
          // Checkbox logic
          if (!this.selectedCategory) {
               this.machines = [...this.allMachines];
          } else {
               this.machines = this.allMachines.filter(m => m.category === this.selectedCategory);
          }
          this.sortMachines();
          this.updatePagination();
     }

     prevPage() {
          if (this.currentPage > 1) {
               this.currentPage--;
               this.updatePagination();
          }
     }

     nextPage() {
          if (this.currentPage < this.totalPages) {
               this.currentPage++;
               this.updatePagination();
          }
     }

     updatePagination() {
          this.totalPages = Math.ceil(this.machines.length / this.pageSize);
          const start = (this.currentPage - 1) * this.pageSize;
          this.paginatedMachines = this.machines.slice(start, start + this.pageSize);
     }


     getImageUrl(path: string): string {
          return `https://localhost:7187/${path.replace(/\\/g, '/')}`;
     }

     sortMachines() {
          let compareFn: (a: any, b: any) => number;

          switch (this.selectedSort) {
               case 'name':
                    compareFn = (a, b) => a.name.localeCompare(b.name);
                    break;
               // case 'price':
               //      compareFn = (a, b) => parseFloat(a.price || 0) - parseFloat(b.price || 0);
               //      break;
               case 'year':
                    compareFn = (a, b) => (a.yearOfManufacture || 0) - (b.yearOfManufacture || 0);
                    break;
               case 'availability':
                    compareFn = (a, b) => a.availability.localeCompare(b.availability);
                    break;
               case 'working_condition':
                    compareFn = (a, b) => a.workingCondition.localeCompare(b.workingCondition);
                    break;
               case 'lastModifiedDate':
                    compareFn = (a, b) => {
                         const dateA = a.lastModifiedDate ? new Date(a.lastModifiedDate).getTime() : 0;
                         const dateB = b.lastModifiedDate ? new Date(b.lastModifiedDate).getTime() : 0;
                         return dateA - dateB;
                    };
                    break;
               default:
                    compareFn = (a, b) => a.name.localeCompare(b.name);
          }

          this.machines.sort((a, b) => {
               const result = compareFn(a, b);
               return this.sortOrder === 'asc' ? result : -result;
          });
     }



     onPriceNegotiableChange(event: Event) {
          const target = event.target as HTMLInputElement;
          this.machineForm.get('price_negotiable')?.setValue(target.checked);
     }

     onMainImageSelected(event: any) {
          const input = event.target as HTMLInputElement;
          if (input.files && input.files.length > 0) {
               this.selectedMainImage = input.files[0];

               // Optional: Show preview of newly selected image
               const reader = new FileReader();
               reader.onload = () => {
                    this.mainImagePreview = reader.result as string;
               };
               reader.readAsDataURL(this.selectedMainImage);
          }

          //this.selectedMainImage = event.target.files[0] || null;
     }

     onSupportingImagesSelected(event: any) {
          const input = event.target as HTMLInputElement;
          if (input.files) {
               this.selectedSupportingImages = Array.from(input.files).slice(0, 5); // Limit to 5 images
               this.supportingImagePreviews = [];

               this.selectedSupportingImages.forEach(file => {
                    const reader = new FileReader();
                    reader.onload = () => {
                         this.supportingImagePreviews.push(reader.result as string);
                    };
                    reader.readAsDataURL(file);
               });
          }
     }


     saveMachine() {
          if (this.machineForm.invalid) {
               this.machineForm.markAllAsTouched();  // highlight validation errors
               if (typeof window !== 'undefined') {
                    alert('Please fill out the form correctly.');
               } else {
                    console.log('Please fill out the form correctly (server-side).');
               }
               return;
          }

          const formData = new FormData();
          Object.entries(this.machineForm.value).forEach(([key, value]) => {
               const pascalKey = key.replace(/(^\w|_\w)/g, (match) =>
                    match.replace('_', '').toUpperCase()
               );
               formData.append(pascalKey, value !== null && value !== undefined ? value.toString() : '');
          });

          if (this.selectedMainImage) {
               formData.append('mainImage', this.selectedMainImage);
          }

          if (this.selectedSupportingImages && this.selectedSupportingImages.length > 0) {
               this.selectedSupportingImages.forEach((file, index) => {
                    formData.append('MachineImages', file);
               });
          }

          for (const [key, value] of formData.entries()) {
               console.log(`${key}:`, value);
          }

          if (this.editingMachineId) {
               this.machineService.updateMachine(this.editingMachineId, formData).subscribe({
                    next: () => {
                         if (typeof window !== 'undefined') {
                              alert('Machine updated successfully.');
                         } else {
                              console.log('Machine updated successfully (server-side).');
                         }
                         this.resetForm();
                         this.loadMachines();
                         window.location.reload();
                    },
                    error: (error) => {
                         console.error('Error response:', error);
                         const errorDetails = error?.error?.errors;
                         if (errorDetails) {
                              const messages = Object.entries(errorDetails)
                                   .map(([field, errs]) => `${field}: ${(errs as string[]).join(', ')}`)
                                   .join('\n');
                              if (typeof window !== 'undefined') {
                                   alert('Validation failed:\n' + messages);
                              } else {
                                   console.log('Validation failed (server-side):\n' + messages);
                              }
                         } else {
                              if (typeof window !== 'undefined') {
                                   alert('Failed to update machine.' + (error?.message || ''));
                              } else {
                                   console.log('Failed to update machine. (server-side)' + (error?.message || ''));
                              }
                         }
                    }
               });
          }
          else {
               this.machineService.createMachine(formData).subscribe({
                    next: () => {
                         if (typeof window !== 'undefined') {
                              alert('Machine added successfully!');
                         } else {
                              console.log('Machine added successfully! (server-side).');
                         }
                         this.resetForm();
                         this.loadMachines();
                         window.location.reload();
                    },
                    error: (error) => {
                         console.error('Error response:', error);
                         const errorDetails = error?.error?.errors;
                         if (errorDetails) {
                              const messages = Object.entries(errorDetails)
                                   .map(([field, errs]) => `${field}: ${(errs as string[]).join(', ')}`)
                                   .join('\n');
                              if (typeof window !== 'undefined') {
                                   alert('Validation failed:\n' + messages);
                              } else {
                                   console.log('Validation failed (server-side):\n' + messages);
                              }
                         } else {
                              if (typeof window !== 'undefined') {
                                   alert('Failed to save machine.' + (error?.message || ''));
                              } else {
                                   console.log('Failed to save machine. (server-side)' + (error?.message || ''));
                              }
                         }
                    }
               });
          }
     }


     closeAddMachineModal() {
          this.resetForm();
     }


     resetForm() {
          this.machineForm.reset({
               number_of_colors: 0,
               year_of_manufacture: null,
               max_speed: null,
               power_supply: null,
               price_negotiable: true
          });
          this.selectedMainImage = null;
          this.selectedSupportingImages = [];
          this.supportingImagePreviews = [];
          this.mainImagePreview = null;
          this.editingMachineId = null;
          this.showAddMachineModal = false;
     }

     deleteMachine(id: number) {
          if (!confirm('Are you sure you want to delete this machine?')) return;
          this.machineService.deleteMachine(id).subscribe({
               next: () => {
                    if (typeof window !== 'undefined') {
                         alert('Machine deleted.');
                    } else {
                         console.log('Machine deleted (server-side).');
                    }
                    this.loadMachines();
               },
               error: () => {
                    if (typeof window !== 'undefined') {
                         alert('Failed to delete machine.');
                    } else {
                         console.log('Failed to delete machine (server-side).');
                    }
               }
          });
     }

     editMachine(machine: any) {
          this.editingMachineId = machine.machineId;

          this.machineForm.patchValue({
               name: machine.name,
               number_of_colors: machine.numberOfColors,
               model: machine.model,
               type: machine.type,
               category: machine.category,
               printing_size: machine.printingSize,
               year_of_manufacture: machine.yearOfManufacture,
               max_speed: machine.maxSpeed,
               power_supply: machine.powerSupply,
               control_system: machine.controlSystem,
               description: machine.description,
               availability: machine.availability,
               working_condition: machine.workingCondition,
               service_history: machine.serviceHistory,
               price: machine.price,
               price_negotiable: machine.priceNegotiable,
          });

          this.mainImagePreview = this.getImageUrl(machine.mainImagePath);
          this.supportingImagePreviews = machine.machineImages.map((img: any) => this.getImageUrl(img.imagePath));
          this.showAddMachineModal = true;
     }



     // getAllImages(): string[] {
     //      if (!this.mainImagePreview && (!this.supportingImagePreviews || this.supportingImagePreviews.length === 0)) {
     //           return [];
     //      }
     //      return [ this.mainImagePreview ?? '', ...(this.supportingImagePreviews ?? []) ];
     // }

     getAllImages(): string[] {
          const arr: string[] = [];
          if (this.mainImagePreview) arr.push(this.mainImagePreview);
          if (this.supportingImagePreviews && this.supportingImagePreviews.length) {
               arr.push(...this.supportingImagePreviews);
          }
          return arr;
     }



     openImageModal(imageList: string[], index: number): void {
          this.modalImageList = imageList;
          this.selectedImageIndex = index;
          this.isImageModalOpen = true;
     }

     closeImageModal(): void {
          this.isImageModalOpen = false;
     }

     nextImage(): void {
          if (this.modalImageList.length > 0) {
               this.selectedImageIndex = (this.selectedImageIndex + 1) % this.modalImageList.length;
          }
     }

     prevImage(): void {
          if (this.modalImageList.length > 0) {
               this.selectedImageIndex =
                    (this.selectedImageIndex - 1 + this.modalImageList.length) % this.modalImageList.length;
          }
     }

     viewMachine(machine: any) {
          this.selectedMachine = machine;
          this.mainImagePreview = this.getImageUrl(machine.mainImagePath);
          this.supportingImagePreviews = machine.machineImages.map((img: any) => this.getImageUrl(img.imagePath));
          this.showViewModal = true;
     }

     closeViewModal() {
          this.showViewModal = false;
          this.selectedMachine = null;
     }

     openBuyModal(machineId: number) {
          this.selectedMachineId = machineId;
          this.showBuyModal = true;
          this.buyForm.reset();
     }

     closeBuyModal() {
          this.showBuyModal = false;
          this.selectedMachineId = null;
     }

     submitBuyForm() {
          if (this.buyForm.invalid) {
               this.buyForm.markAllAsTouched();
               return;
          }
          const buyData = {
               MachineId: this.selectedMachineId,
               ...this.buyForm.value
          };
          this.machineService.buyMachine(buyData).subscribe({
               next: () => {
                    alert('Your request to buy the machine has been submitted!');
                    this.closeBuyModal();
               },
               error: () => {
                    alert('Failed to submit your request.');
               }
          });
     }


     isBrowserWindow(): boolean {
          return typeof window !== 'undefined';
     }

     showAlert(msg: string) {
          if (this.isBrowserWindow()) window.alert(msg);
          else console.log('ALERT (server):', msg);
     }

     confirmAction(msg: string): boolean {
          return this.isBrowserWindow() ? window.confirm(msg) : true; // default allow on server
     }

}