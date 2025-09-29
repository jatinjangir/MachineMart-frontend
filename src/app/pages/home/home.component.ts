import { Component, Inject, OnInit, PLATFORM_ID, importProvidersFrom } from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { MachineService } from '../../services/machine.service';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { HttpClient, HttpClientModule } from '@angular/common/http';


@Component({
     selector: 'app-home',
     imports: [CommonModule, ReactiveFormsModule, RouterLink],
     templateUrl: './home.component.html',
     styleUrl: './home.component.css',
     providers: [

     ]
})
export class HomeComponent implements OnInit {
     showSellModal = false;
     isLoading = false;
     isLoggedIn = false;

     machines: any[] = [];
     machineForm: FormGroup;

     latestMachines: any[] = [];

     selectedMachine: any = null;
     showViewModal: boolean = false;
     supportingImagePreviews: string[] = [];
     mainImagePreview: string | null = null;

     selectedImageIndex: number = 0;
     isImageModalOpen: boolean = false;
     modalImageList: string[] = [];

     selectedMachineImages: File[] = [];
     selectedMachineImagePreviews: string[] = [];

     showBuyModal = false;
     selectedMachineId: number | null = null;
     buyForm: FormGroup;

     private isBrowser: boolean;



     constructor(private fb: FormBuilder, 
          private http: HttpClient, 
          private router: Router, 
          private machineService: MachineService,
     @Inject(PLATFORM_ID) private platformId: Object) 
     {          
          this.isBrowser = isPlatformBrowser(this.platformId); 
          
          this.machineForm = this.fb.group({
               MachineName: ['', Validators.required],
               Description: ['', [Validators.required, Validators.minLength(10)]],
               Price: ['', [Validators.required, Validators.pattern(/^\d+$/)]],
               SellerName: ['', Validators.required],
               PhoneNumber: [null, [Validators.required, Validators.pattern(/^\d+$/)]],
               EmailId: ['', [Validators.required, Validators.email]],
          });

          this.buyForm = this.fb.group({
               BuyerName: ['', Validators.required],
               BuyerPhone: ['', [Validators.required, Validators.pattern(/^\d+$/)]],
               BuyerEmail: ['', [Validators.required, Validators.email]]
          });
     }


     ngOnInit() {
          this.fetchLatestMachines();

          this.machineForm = this.fb.group({
               MachineName: ['', Validators.required],
               Description: ['', [Validators.required, Validators.minLength(10)]],
               Price: ['', [Validators.required, Validators.pattern(/^\d+$/)]],
               SellerName: ['', Validators.required],
               PhoneNumber: [null, [Validators.required, Validators.pattern(/^\d+$/)]],
               EmailId: ['', [Validators.required, Validators.email]],
          });

          this.buyForm = this.fb.group({
               BuyerName: ['', Validators.required],
               BuyerPhone: ['', [Validators.required, Validators.pattern(/^\d+$/)]],
               BuyerEmail: ['', [Validators.required, Validators.email]]
          });         

          if (this.isBrowser) { 
               this.isLoggedIn = !!sessionStorage.getItem('jwtToken');
          }
     }


     onMachineImagesSelected(event: any) {
          const input = event.target as HTMLInputElement;
          if (input.files) {
               const files = Array.from(input.files);
               this.selectedMachineImages = files.length > 5 ? files.slice(0, 5) : files;

               // Clear previous previews
               this.selectedMachineImagePreviews = [];

               // Generate previews
               this.selectedMachineImages.forEach(file => {
                    const reader = new FileReader();
                    reader.onload = (e: any) => {
                         this.selectedMachineImagePreviews.push(e.target.result);
                    };
                    reader.readAsDataURL(file);
               });
          }
     }

     sellMachine(event: Event) {
          event.preventDefault();

          if (this.machineForm.invalid || this.selectedMachineImages.length > 5) {
               this.machineForm.markAllAsTouched();
               if (typeof window !== 'undefined') {
                    alert('Please fill out the form correctly and upload up to 5 images.');
               } else {
                    console.log('Please fill out the form correctly and upload up to 5 images (server-side).');
               }
               return;
          }

          const formData = new FormData();
          Object.entries(this.machineForm.value).forEach(([key, value]) => {
               // const pascalKey = key.replace(/(^\w|_\w)/g, (match) =>
               //      match.replace('_', '').toUpperCase()
               // );
               formData.append(key, value !== null && value !== undefined ? value.toString() : '');
          });

          // Add images to formData
          if (this.selectedMachineImages && this.selectedMachineImages.length > 0) {
               this.selectedMachineImages.forEach((file, index) => {
                    formData.append('MachineImages', file);
               });
          }

          this.machineService.sellMachine(formData).subscribe({
               next: () => {
                    if (typeof window !== 'undefined') {
                         alert('Machine submitted for selling successfully!');
                    } else {
                         console.log('Machine submitted for selling successfully! (server-side).');
                    }
                    this.machineForm.reset();
                    this.selectedMachineImages = [];
                    this.showSellModal = false;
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
                              alert('Failed to submit machine.' + (error?.message || ''));
                         } else {
                              console.log('Failed to submit machine. (server-side)' + (error?.message || ''));
                         }
                    }
               }
          });
     }

     fetchLatestMachines(): void {
          this.isLoading = true;
          this.machineService.getMachines().subscribe({
               next: (data) => {
                    this.machines = data || [];
                    this.machines.sort((a, b) => {
                         const dateA = a.lastModifiedDate ? new Date(a.lastModifiedDate).getTime() : 0;
                         const dateB = b.lastModifiedDate ? new Date(b.lastModifiedDate).getTime() : 0;
                         return dateB - dateA; // Most recent first
                    });
                    this.latestMachines = this.machines.slice(0, 6);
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

     viewMachine(machine: any): void {
          this.selectedMachine = machine;
          this.mainImagePreview = this.getImageUrl(machine.mainImagePath);
          this.supportingImagePreviews = machine.machineImages.map((img: any) => this.getImageUrl(img.imagePath));
          this.showViewModal = true;
     }

     closeViewModal() {
          this.showViewModal = false;
          this.selectedMachine = null;
     }

     getImageUrl(path: string): string {
          return `https://localhost:7187/${path.replace(/\\/g, '/')}`;
     }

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
}
